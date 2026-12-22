#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import dotenv from "dotenv";
import { ASSETS, CLIENTS, ROOT, ensureDir } from "../lib/util.mjs";

dotenv.config({ path: path.join(ROOT, ".env"), quiet: true });

// Makes a music bed or a sound effect with ElevenLabs and saves it where the
// pipeline looks for it. Do this ONCE per client (or once for the agency),
// then every short reuses the file for free.
//
//   npm run gen-audio -- music "upbeat acoustic, friendly, no vocals" --client chillys
//   npm run gen-audio -- music "warm corporate bed, no vocals"            (agency default)
//   npm run gen-audio -- sfx "fast cinematic whoosh"

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { client: { type: "string" }, seconds: { type: "string" } },
});
const [kind, ...rest] = positionals;
const prompt = rest.join(" ");
const key = process.env.ELEVENLABS_API_KEY || "";
if (!["music", "sfx"].includes(kind) || !prompt) {
  console.log('Usage: npm run gen-audio -- music "describe the music" [--client name] [--seconds 30]\n       npm run gen-audio -- sfx "describe the sound" [--seconds 1]');
  process.exit(1);
}
if (key.length < 10 || /paste/i.test(key)) {
  console.error("Add your ELEVENLABS_API_KEY to video-pipeline/.env first.");
  process.exit(1);
}

const api = process.env.ELEVENLABS_BASE_URL || "https://api.elevenlabs.io";
const seconds = Number(values.seconds || (kind === "music" ? 30 : 1));
const request =
  kind === "music"
    ? { url: `${api}/v1/music`, body: { prompt, music_length_ms: Math.round(seconds * 1000) } }
    : { url: `${api}/v1/sound-generation`, body: { text: prompt, duration_seconds: seconds } };

const res = await fetch(request.url, {
  method: "POST",
  headers: { "xi-api-key": key, "content-type": "application/json" },
  body: JSON.stringify(request.body),
});
if (!res.ok) {
  console.error(`ElevenLabs said ${res.status}: ${(await res.text()).slice(0, 300)}`);
  process.exit(1);
}

const out =
  kind === "sfx"
    ? path.join(ensureDir(path.join(ASSETS, "sfx")), "whoosh.mp3")
    : values.client
      ? path.join(ensureDir(path.join(CLIENTS, values.client, "brand")), "music.mp3")
      : path.join(ensureDir(path.join(ASSETS, "music")), "default.mp3");
fs.writeFileSync(out, Buffer.from(await res.arrayBuffer()));
console.log(`Saved ${path.relative(process.cwd(), out)} (${seconds}s). Every short will now use it.`);
