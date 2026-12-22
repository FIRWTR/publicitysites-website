#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import dotenv from "dotenv";
import { listClients } from "../lib/brand.mjs";
import { makeShort } from "../lib/short.mjs";
import { ROOT, TEMPLATES } from "../lib/util.mjs";

dotenv.config({ path: path.join(ROOT, ".env"), quiet: true });

const HELP = `
new-short: make a finished vertical short for a client

  npm run new-short -- <client> <template> "<topic or script>" [options]

  Templates: ${TEMPLATES.join(", ")}

  Examples
    npm run new-short -- chillys promo "New summer menu is here"
    npm run new-short -- little-school promo --script "Enrollment is open. Small classes. Big smiles. Book a tour today."
    npm run new-short -- chillys testimonial --quote "Best burger in town, hands down." --author "Maria G."
    npm run new-short -- little-school spotlight "Our new music room" --title "Ms. Rivera" --subtitle "Music teacher"
    npm run new-short -- chillys evergreen
    npm run batch -- batches/example.json

  Options
    --topic "..."        What the short is about. The script gets written for you.
    --script "..."       The exact words to say, or a path to a .txt / .json script file.
    --quote "..."        Testimonial: the customer's real words.
    --author "..."       Testimonial: who said it.
    --title "..."        Spotlight: name on the lower-third.
    --subtitle "..."     Spotlight: line under the name.
    --format wide        1920x1080 landscape instead of 1080x1920 vertical.
    --voice system       Use the computer's free voice. "silent" for no voice at all.
    --voice-id ID        ElevenLabs voice for this short only.
    --footage a.jpg,b.mp4  Use exactly these files from the client's footage folder.
    --shuffle            Pick footage at random instead of in name order.
    --no-music           Leave the music out.
    --music path.mp3     Use this music file.
    --duration 15        Minimum length in seconds.
    --name my-file-name  Name for the output files.
    --batch file.json    Make every short listed in a JSON file.
`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    client: { type: "string" },
    template: { type: "string" },
    topic: { type: "string" },
    script: { type: "string" },
    quote: { type: "string" },
    author: { type: "string" },
    title: { type: "string" },
    subtitle: { type: "string" },
    format: { type: "string" },
    voice: { type: "string" },
    "voice-id": { type: "string" },
    footage: { type: "string" },
    shuffle: { type: "boolean" },
    "no-music": { type: "boolean" },
    music: { type: "string" },
    duration: { type: "string" },
    name: { type: "string" },
    batch: { type: "string" },
    help: { type: "boolean", short: "h" },
  },
});

/** A long or multi-sentence third argument is a script; a short phrase is a topic. */
const looksLikeScript = (text) =>
  (fs.existsSync(text) && fs.statSync(text).isFile()) || text.split(/\s+/).length > 20 || text.split(/[.!?]\s+/).length >= 3;

const runBatch = async (file) => {
  if (!fs.existsSync(file)) throw new Error(`Batch file not found: ${file}`);
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  const shorts = Array.isArray(data) ? data : data.shorts;
  if (!Array.isArray(shorts) || shorts.length === 0) throw new Error('The batch file needs a "shorts" list with at least one entry.');
  const defaults = Array.isArray(data) ? {} : data.defaults || {};
  console.log(`Batch: ${shorts.length} shorts from ${file}`);
  const results = [];
  for (const [i, entry] of shorts.entries()) {
    const job = { ...defaults, ...entry };
    try {
      const r = await makeShort(job);
      results.push({ ok: true, label: path.relative(process.cwd(), r.outFile), characters: r.engine === "elevenlabs" ? r.characters : 0 });
    } catch (err) {
      // One bad entry should not sink the rest of the batch.
      console.error(`  ✗ Short ${i + 1} (${job.client || "?"} / ${job.template || "?"}) failed: ${err.message}`);
      results.push({ ok: false, label: `#${i + 1} ${job.client || "?"} / ${job.template || "?"}: ${err.message.split("\n")[0]}` });
    }
  }
  const good = results.filter((r) => r.ok);
  console.log(`\nBatch finished: ${good.length} of ${results.length} made.`);
  for (const r of results) console.log(`  ${r.ok ? "✓" : "✗"} ${r.label}`);
  const chars = good.reduce((n, r) => n + r.characters, 0);
  if (chars) console.log(`  ElevenLabs usage for this batch: ${chars} characters (about ${Math.ceil(chars / 2)} credits on Flash v2.5).`);
  if (good.length < results.length) process.exitCode = 1;
};

const main = async () => {
  if (values.help) return console.log(HELP);
  if (values.batch) return runBatch(values.batch);

  const client = values.client || positionals[0];
  const template = values.template || positionals[1];
  const third = positionals.slice(2).join(" ").trim();
  if (!client || !template) {
    console.log(HELP);
    const clients = listClients();
    if (clients.length) console.log(`  Your clients: ${clients.join(", ")}\n`);
    process.exitCode = 1;
    return;
  }
  const job = {
    client,
    template,
    topic: values.topic,
    script: values.script,
    quote: values.quote,
    author: values.author,
    title: values.title,
    subtitle: values.subtitle,
    format: values.format,
    voice: values.voice,
    voiceId: values["voice-id"],
    footage: values.footage ? values.footage.split(",").map((s) => s.trim()).filter(Boolean) : undefined,
    shuffle: values.shuffle,
    music: values["no-music"] ? false : values.music,
    duration: values.duration ? Number(values.duration) : undefined,
    name: values.name,
  };
  if (third && !job.topic && !job.script) {
    if (looksLikeScript(third)) job.script = third;
    else job.topic = third;
  }
  await makeShort(job);
};

main().catch((err) => {
  console.error(`\n✗ ${err.message}\n`);
  process.exitCode = 1;
});
