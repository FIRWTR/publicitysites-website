import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { CACHE, ensureDir, ffmpeg, hasCommand, hash, log, mediaDuration } from "./util.mjs";

// Flash v2.5 is ElevenLabs' cheapest voice model (half the credits of
// Multilingual v2) and is plenty for a 20 second voiceover.
const DEFAULT_MODEL = "eleven_flash_v2_5";
const DEFAULT_VOICE = "JBFqnCBsd6RMkjVDRZzb"; // "George", one of ElevenLabs' stock voices

const hasKey = () => {
  const key = process.env.ELEVENLABS_API_KEY || "";
  return key.length > 10 && !/paste|your[_-]?key|xxx/i.test(key);
};

const splitWords = (text) => text.trim().split(/\s+/).filter(Boolean);

/**
 * When we have audio but no word timestamps (system voice) or no audio at
 * all (silent), spread the words across the duration. Longer words get more
 * time and sentence ends get a short pause, which is close enough to read well.
 */
export const estimateWords = (text, durationSec) => {
  const words = splitWords(text);
  const weights = words.map((w) => 1.6 + w.replace(/[^A-Za-z0-9]/g, "").length * 0.55);
  const pauses = words.map((w) => (/[.!?]$/.test(w) ? 2.6 : /[,;:]$/.test(w) ? 1.2 : 0.25));
  const total = weights.reduce((a, b) => a + b, 0) + pauses.reduce((a, b) => a + b, 0) - pauses[pauses.length - 1];
  const unit = durationSec / total;
  let t = 0;
  return words.map((text, i) => {
    const start = t;
    const end = start + weights[i] * unit;
    t = end + pauses[i] * unit;
    return { text, start, end };
  });
};

/** ElevenLabs returns timing per character. Fold that into timing per word. */
const wordsFromAlignment = (alignment) => {
  const chars = alignment.characters;
  const starts = alignment.character_start_times_seconds;
  const ends = alignment.character_end_times_seconds;
  const words = [];
  let current = null;
  for (let i = 0; i < chars.length; i++) {
    if (/\s/.test(chars[i])) {
      if (current) words.push(current);
      current = null;
    } else if (current) {
      current.text += chars[i];
      current.end = ends[i];
    } else {
      current = { text: chars[i], start: starts[i], end: ends[i] };
    }
  }
  if (current) words.push(current);
  return words;
};

const elevenLabs = async (text, voiceId, outFile) => {
  const model = process.env.ELEVENLABS_MODEL || DEFAULT_MODEL;
  // Same words + same voice = same audio, so never pay for it twice.
  const cacheBase = path.join(ensureDir(path.join(CACHE, "voiceover")), hash(`${model}|${voiceId}|${text}`));
  if (fs.existsSync(`${cacheBase}.mp3`) && fs.existsSync(`${cacheBase}.json`)) {
    fs.copyFileSync(`${cacheBase}.mp3`, outFile);
    log("Voiceover reused from cache (no ElevenLabs charge).");
    return JSON.parse(fs.readFileSync(`${cacheBase}.json`, "utf8"));
  }
  const api = process.env.ELEVENLABS_BASE_URL || "https://api.elevenlabs.io";
  const res = await fetch(`${api}/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ text, model_id: model }),
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    const hint = res.status === 401 ? " Check ELEVENLABS_API_KEY in .env." : res.status === 404 ? " Check the voice ID." : "";
    throw new Error(`ElevenLabs said ${res.status}.${hint} ${detail}`);
  }
  const data = await res.json();
  fs.writeFileSync(outFile, Buffer.from(data.audio_base64, "base64"));
  const words = wordsFromAlignment(data.alignment);
  fs.copyFileSync(outFile, `${cacheBase}.mp3`);
  fs.writeFileSync(`${cacheBase}.json`, JSON.stringify(words));
  log(`Voiceover by ElevenLabs (${model}, ${text.length} characters).`);
  return words;
};

/** Free robot voice built into the computer. Good enough to check timing. */
const systemVoice = async (text, outFile) => {
  const tmp = outFile.replace(/\.mp3$/, ".tmp.wav");
  if (process.platform === "darwin" && hasCommand("say")) {
    const aiff = outFile.replace(/\.mp3$/, ".aiff");
    execFileSync("say", ["-o", aiff, text]);
    await ffmpeg(["-i", aiff, tmp]);
    fs.rmSync(aiff);
  } else if (hasCommand("espeak-ng") || hasCommand("espeak")) {
    execFileSync(hasCommand("espeak-ng") ? "espeak-ng" : "espeak", ["-s", "165", "-w", tmp, text]);
  } else if (process.platform === "win32") {
    const ps = `Add-Type -AssemblyName System.Speech; $s = New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.SetOutputToWaveFile('${tmp}'); $s.Speak([Console]::In.ReadToEnd())`;
    execFileSync("powershell", ["-NoProfile", "-Command", ps], { input: text });
  } else {
    return false;
  }
  await ffmpeg(["-i", tmp, "-ar", "44100", "-b:a", "128k", outFile]);
  fs.rmSync(tmp);
  return true;
};

/**
 * Piper: a free voice that runs on this computer and sounds far better than
 * the built-in robot voices. Used when PIPER_MODEL in .env points at a voice
 * file (see README). Each sentence is spoken separately so we know exactly
 * when each one starts, which keeps the captions in step.
 */
const piperVoice = async (text, outFile) => {
  const model = process.env.PIPER_MODEL;
  const bin = process.env.PIPER_BIN || "piper";
  if (!model || !fs.existsSync(model) || !(fs.existsSync(bin) || hasCommand(bin))) return null;
  const sentences = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g).map((t) => t.trim()).filter(Boolean);
  const gap = 0.28; // pause between sentences
  const words = [];
  const parts = [];
  let t = 0;
  for (const [i, sentence] of sentences.entries()) {
    const wav = outFile.replace(/\.mp3$/, `.part${i}.wav`);
    execFileSync(bin, ["--model", model, "--output_file", wav], { input: sentence, stdio: ["pipe", "ignore", "ignore"] });
    const d = await mediaDuration(wav);
    for (const w of estimateWords(sentence, d - 0.12)) words.push({ text: w.text, start: t + 0.04 + w.start, end: t + 0.04 + w.end });
    parts.push(wav);
    t += d + gap;
  }
  const inputs = parts.flatMap((f) => ["-i", f]);
  const chain = parts.map((_, i) => `[${i}:a]apad=pad_dur=${gap}[p${i}]`).join(";");
  await ffmpeg([...inputs, "-filter_complex", `${chain};${parts.map((_, i) => `[p${i}]`).join("")}concat=n=${parts.length}:v=0:a=1,loudnorm=I=-16:TP=-1.5[out]`, "-map", "[out]", "-ar", "44100", "-b:a", "160k", outFile]);
  for (const f of parts) fs.rmSync(f);
  return words;
};

/**
 * Makes the voiceover and works out when each word is spoken.
 * Order of preference: ElevenLabs (if a key is set), Piper (if set up), the
 * computer's built-in voice, then silence with estimated timing.
 * Returns { file | null, words, durationSec, engine }.
 */
export const makeVoiceover = async ({ text, voiceId, outFile, mode = "auto" }) => {
  const expected = splitWords(text).length;

  if (mode !== "silent" && mode !== "system" && hasKey()) {
    const words = await elevenLabs(text, voiceId || process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE, outFile);
    const durationSec = await mediaDuration(outFile);
    // If the word count ever disagrees with the script, fall back to estimating.
    const ok = words.length === expected;
    return { file: outFile, words: ok ? words : estimateWords(text, durationSec), durationSec, engine: "elevenlabs" };
  }

  if (mode !== "silent") {
    if (mode === "auto") log("No ELEVENLABS_API_KEY in .env, so trying the computer's built-in voice instead.");
    const piperWords = await piperVoice(text, outFile);
    if (piperWords) {
      log("Voiceover by Piper (free local voice, placeholder quality).");
      return { file: outFile, words: piperWords, durationSec: await mediaDuration(outFile), engine: "piper" };
    }
    if (await systemVoice(text, outFile)) {
      const durationSec = await mediaDuration(outFile);
      log("Voiceover by the system voice (placeholder quality).");
      // System voices leave a little silence at both ends.
      const words = estimateWords(text, Math.max(0.5, durationSec - 0.25)).map((w) => ({ ...w, start: w.start + 0.1, end: w.end + 0.1 }));
      return { file: outFile, words, durationSec, engine: "system" };
    }
    log("No system voice found on this machine.");
  }

  // Silent: about 2.7 words a second, the pace of a typical voiceover.
  const durationSec = Math.max(2, expected / 2.7);
  log("Rendering with no voiceover (captions timed at a normal reading pace).");
  return { file: null, words: estimateWords(text, durationSec), durationSec, engine: "silent" };
};
