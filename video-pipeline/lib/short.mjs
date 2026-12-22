import fs from "node:fs";
import path from "node:path";
import { loadBrand } from "./brand.mjs";
import { getGoogleFont } from "./fonts.mjs";
import { pickFootage, prepareFootage } from "./footage.mjs";
import { jobFolder, renderShort } from "./render.mjs";
import { narration, scriptFromText, testimonialScript, writeScript } from "./script.mjs";
import { ASSETS, TEMPLATES, ensureDir, hash, log, slugify, today } from "./util.mjs";
import { estimateWords, makeVoiceover } from "./voice.mjs";

const FORMATS = { vertical: { suffix: "", width: 1080, height: 1920 }, wide: { suffix: "-Wide", width: 1920, height: 1080 } };
const VO_START = 0.6; // seconds of intro before the voice comes in
const TAIL = 1.5; // seconds the end card holds after the last word
const AUDIO_EXT = [".mp3", ".wav", ".m4a", ".aac"];

const firstAudio = (dir, base) => AUDIO_EXT.map((ext) => path.join(dir, base + ext)).find((f) => fs.existsSync(f)) || null;

/** Client's own music first, then your agency default, then the built-in placeholder bed. */
const findMusic = (clientDir, choice) => {
  if (choice === false || choice === "none") return null;
  if (typeof choice === "string") {
    const file = path.resolve(choice);
    if (!fs.existsSync(file)) throw new Error(`Music file not found: ${choice}`);
    return file;
  }
  return firstAudio(path.join(clientDir, "brand"), "music") || firstAudio(path.join(ASSETS, "music"), "default") || firstAudio(path.join(ASSETS, "music"), "placeholder-bed");
};

/** Works out when each part of the script (hook, body, call to action) is spoken. */
const buildSegments = (script, words) => {
  const count = (s) => s.trim().split(/\s+/).filter(Boolean).length;
  const parts = [
    { kind: "hook", text: script.hook },
    { kind: "body", text: script.body.join(" ") },
    { kind: "cta", text: script.cta },
  ].filter((p) => p.text);
  let i = 0;
  return parts.map((p) => {
    const n = count(p.text);
    const first = words[Math.min(i, words.length - 1)];
    const last = words[Math.min(i + n - 1, words.length - 1)];
    i += n;
    return { ...p, start: first.start, end: last.end };
  });
};

/**
 * Makes one short from start to finish. `job` fields:
 *   client, template               required
 *   topic | script                 what it is about, or the exact words (text or a file)
 *   quote, author                  testimonial
 *   title, subtitle                spotlight lower-third
 *   format                         "vertical" (default) or "wide"
 *   voice                          "auto" (default), "system" or "silent"
 *   voiceId                        ElevenLabs voice for this one short
 *   music                          false / "none" to turn off, or a path to a file
 *   footage, shuffle               exact files to use, or pick at random
 *   duration                       minimum length in seconds (the end card holds longer)
 *   name                           output file name (otherwise built from the date and hook)
 */
export const makeShort = async (job) => {
  const started = Date.now();
  const template = String(job.template || "").toLowerCase();
  if (!job.client) throw new Error("Missing client name.");
  if (!TEMPLATES.includes(template)) throw new Error(`Unknown template "${job.template}". Choose one of: ${TEMPLATES.join(", ")}`);
  const format = FORMATS[job.format || "vertical"];
  if (!format) throw new Error(`Unknown format "${job.format}". Use "vertical" or "wide".`);

  const { brand, dir, logoFile, fontFile } = loadBrand(job.client);
  console.log(`\n▶ ${brand.name}: ${template}${job.format === "wide" ? " (wide)" : ""}`);

  // 1. Script
  const extras = { quote: job.quote, author: job.author, title: job.title, subtitle: job.subtitle };
  const script =
    template === "testimonial"
      ? testimonialScript(brand, extras)
      : job.script
        ? scriptFromText(job.script, brand, extras)
        : await writeScript({ brand, template, topic: job.topic, extras });
  const text = narration(script);

  const base = job.name ? slugify(job.name, 80) : `${today()}-${template}-${slugify(script.extras?.title || job.topic || script.hook)}`;
  const { jobDir, jobRel } = await jobFolder(`${job.client}-${base}-${hash(text + Date.now())}`);

  try {
    // 2. Voiceover and word timing
    let vo = await makeVoiceover({
      text,
      voiceId: job.voiceId || brand.voiceId,
      outFile: path.join(jobDir, "voiceover.mp3"),
      mode: job.voice || "auto",
    });
    if (vo.engine === "silent" && job.duration) {
      // No audio to match, so pace the captions to fill the requested length.
      const speak = Math.max(2, job.duration - VO_START - TAIL);
      vo = { ...vo, durationSec: speak, words: estimateWords(text, speak) };
    }
    const segments = buildSegments(script, vo.words);

    // 3. Timeline
    const cta = segments.find((s) => s.kind === "cta");
    const voEnd = vo.words[vo.words.length - 1].end;
    const outroStartSec = VO_START + (cta ? cta.start - 0.2 : voEnd + 0.3);
    const totalSec = Math.max(VO_START + voEnd + TAIL, outroStartSec + 2.8, job.duration || 0);

    // 4. Footage
    const wanted = template === "promo" ? Math.min(5, Math.max(3, Math.round(outroStartSec / 2.6))) : template === "spotlight" ? 3 : 2;
    const picked = pickFootage(path.join(dir, "footage"), { count: wanted, only: job.footage, shuffle: job.shuffle });
    const slotSec = picked.length ? (outroStartSec + 0.5) / picked.length + 0.4 : 0;
    const media = await prepareFootage(picked, { jobDir, jobRel, width: format.width, height: format.height, slotSec });

    // 5. Brand assets and audio beds
    const copyIn = (file, name) => {
      if (!file) return null;
      const target = name + path.extname(file).toLowerCase();
      fs.copyFileSync(file, path.join(jobDir, target));
      return `${jobRel}/${target}`;
    };
    // The client's own font file wins. Otherwise fetch the Google Font named in brand.json.
    const fontFaces = fontFile ? [{ file: fontFile, weight: "100 900" }] : await getGoogleFont(brand.font);
    const fonts = fontFaces.map((f, i) => ({ src: copyIn(f.file, `font-${i}`), weight: f.weight }));
    const inputProps = {
      template,
      brand,
      logoSrc: copyIn(logoFile, "logo"),
      fonts,
      hook: script.hook,
      words: vo.words,
      segments,
      voiceoverSrc: vo.file ? `${jobRel}/voiceover.mp3` : null,
      musicSrc: copyIn(findMusic(dir, job.music), "music"),
      sfxSrc: copyIn(firstAudio(path.join(ASSETS, "sfx"), "whoosh"), "whoosh"),
      media,
      extras: script.extras || {},
      timing: { voStartSec: VO_START, outroStartSec, totalSec },
    };

    // 6. Render
    const outDir = ensureDir(path.join(dir, "output"));
    const outFile = path.join(outDir, `${base}${format.suffix.toLowerCase()}.mp4`);
    let lastShown = -1;
    await renderShort({
      compositionId: template[0].toUpperCase() + template.slice(1) + format.suffix,
      inputProps,
      outFile,
      onProgress: (p) => {
        const pct = Math.floor(p * 10) * 10;
        if (pct !== lastShown && process.stdout.isTTY) process.stdout.write(`\r  Rendering ${pct}%   `);
        lastShown = pct;
      },
    });
    if (process.stdout.isTTY) process.stdout.write("\r");

    // 7. Caption + hashtags file next to the video, and the script for the record
    const captionFile = outFile.replace(/\.mp4$/, ".caption.txt");
    fs.writeFileSync(
      captionFile,
      `CAPTION\n${script.caption}\n\nHASHTAGS\n${script.hashtags.join(" ")}\n\nVOICEOVER SCRIPT\n${text}\n`,
    );
    const scriptFile = path.join(ensureDir(path.join(dir, "scripts")), `${base}.json`);
    fs.writeFileSync(scriptFile, `${JSON.stringify({ template, topic: job.topic || null, ...script }, null, 2)}\n`);

    const sizeMb = (fs.statSync(outFile).size / 1e6).toFixed(1);
    const rel = (f) => path.relative(process.cwd(), f);
    log(`Video:    ${rel(outFile)}  (${totalSec.toFixed(1)}s, ${sizeMb} MB)`);
    log(`Caption:  ${rel(captionFile)}`);
    log(`Script:   ${rel(scriptFile)}`);
    if (vo.engine === "elevenlabs") {
      log(`ElevenLabs usage: ${text.length} characters (about ${Math.ceil(text.length / 2)} credits on Flash v2.5).`);
    }
    log(`Done in ${Math.round((Date.now() - started) / 1000)}s.`);
    return { outFile, captionFile, scriptFile, totalSec, characters: text.length, engine: vo.engine };
  } finally {
    fs.rmSync(jobDir, { recursive: true, force: true });
  }
};
