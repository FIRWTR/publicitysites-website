#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { makePlaceholderFootage, placeholderLogoSvg } from "../lib/placeholders.mjs";
import { CLIENTS, slugify } from "../lib/util.mjs";

// npm run new-client -- <client-folder-name> "Business Name" [--placeholders]
// Creates the client's folders and a brand.json to fill in.

const args = process.argv.slice(2);
const withFootage = args.includes("--placeholders");
const [slugArg, nameArg] = args.filter((a) => !a.startsWith("--"));
if (!slugArg) {
  console.log('Usage: npm run new-client -- <client-folder-name> "Business Name" [--placeholders]');
  process.exit(1);
}
const slug = slugify(slugArg, 60);
const name = nameArg || slug.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
const dir = path.join(CLIENTS, slug);
if (fs.existsSync(path.join(dir, "brand", "brand.json"))) {
  console.log(`Client "${slug}" already exists. Nothing changed.`);
  process.exit(0);
}

for (const sub of ["brand", "footage", "scripts", "output"]) {
  fs.mkdirSync(path.join(dir, sub), { recursive: true });
  const keep = path.join(dir, sub, ".gitkeep");
  if (!fs.existsSync(keep)) fs.writeFileSync(keep, "");
}

const brand = {
  _how_to_fill_this_in:
    "Replace every value below. Colors are hex codes. font is any Google Font name. logo is a file you put in this brand folder (PNG with a transparent background works best). Delete address or hours if they do not apply.",
  name,
  tagline: "Your tagline here",
  colors: { primary: "#1F4E79", secondary: "#F2B134", accent: "#FFD23F", background: "#0E1B2A", text: "#FFFFFF" },
  font: "Poppins",
  logo: "logo.svg",
  phone: "(555) 555-0100",
  website: "example.com",
  callToAction: "Call today!",
  address: "123 Main Street, Your Town",
  hours: [
    { days: "Monday to Friday", hours: "9am to 5pm" },
    { days: "Saturday and Sunday", hours: "Closed" },
  ],
  hashtags: ["YourTown", "YourIndustry"],
  voiceId: "",
};
fs.writeFileSync(path.join(dir, "brand", "brand.json"), `${JSON.stringify(brand, null, 2)}\n`);
fs.writeFileSync(path.join(dir, "brand", "logo.svg"), placeholderLogoSvg(brand));
if (withFootage) await makePlaceholderFootage(path.join(dir, "footage"), brand);

console.log(`Created clients/${slug}/`);
console.log(`  1. Fill in clients/${slug}/brand/brand.json`);
console.log(`  2. Put the logo in clients/${slug}/brand/ and set "logo" to its file name`);
console.log(`  3. Drop photos and clips into clients/${slug}/footage/`);
console.log(`  4. npm run new-short -- ${slug} promo "What the short is about"`);
