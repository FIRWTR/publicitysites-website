#!/usr/bin/env node
import path from "node:path";
import dotenv from "dotenv";
import { makeShort } from "../lib/short.mjs";
import { ROOT } from "../lib/util.mjs";

dotenv.config({ path: path.join(ROOT, ".env"), quiet: true });

// npm run test-renders
// Renders a 15 second test short for each starter client. It never calls
// ElevenLabs, so it costs nothing and works with no API key: it uses the
// computer's built-in voice if there is one, otherwise no voice.

const tests = [
  {
    client: "little-school",
    template: "promo",
    name: "test-little-school",
    script:
      "Looking for a preschool? This is a test video with placeholder pictures. Add real photos and your brand details. Your message goes right here. Book a tour today!",
  },
  {
    client: "chillys",
    template: "promo",
    name: "test-chillys",
    script:
      "Hungry yet? This is a test video with placeholder pictures. Add real photos and your brand details. Your message goes right here. Stop by today!",
  },
];

let failed = 0;
for (const test of tests) {
  try {
    await makeShort({ ...test, voice: "system", duration: 15 });
  } catch (err) {
    failed++;
    console.error(`  ✗ ${test.client}: ${err.message}`);
  }
}
console.log(failed ? `\n${failed} test render(s) failed.` : "\nBoth test renders worked. Open the MP4s in each client's output folder.");
process.exitCode = failed ? 1 : 0;
