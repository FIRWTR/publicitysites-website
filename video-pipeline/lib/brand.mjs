import fs from "node:fs";
import path from "node:path";
import { CLIENTS } from "./util.mjs";

const DEFAULT_COLORS = { primary: "#1F4E79", secondary: "#F2B134", accent: "#FFD23F", background: "#0E1B2A", text: "#FFFFFF" };

export const clientDir = (client) => path.join(CLIENTS, client);

export const listClients = () =>
  fs.existsSync(CLIENTS) ? fs.readdirSync(CLIENTS).filter((d) => fs.existsSync(path.join(CLIENTS, d, "brand", "brand.json"))) : [];

/** Reads clients/<client>/brand/brand.json and fills in anything missing. */
export const loadBrand = (client) => {
  const dir = clientDir(client);
  const file = path.join(dir, "brand", "brand.json");
  if (!fs.existsSync(file)) {
    const known = listClients();
    throw new Error(
      `No client called "${client}". Expected ${path.relative(process.cwd(), file)}.\n` +
        (known.length ? `  Clients you have: ${known.join(", ")}\n` : "") +
        `  To add one: npm run new-client -- ${client} "Business Name"`,
    );
  }
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (err) {
    throw new Error(`${file} is not valid JSON (${err.message}). Check for a missing comma or quote.`);
  }
  const brand = {
    name: raw.name || client,
    tagline: /^your tagline here$/i.test(raw.tagline || "") ? "" : raw.tagline || "",
    colors: { ...DEFAULT_COLORS, ...(raw.colors || {}) },
    font: raw.font || "Poppins",
    fontFile: raw.fontFile || "",
    logo: raw.logo || "",
    phone: raw.phone || "",
    website: raw.website || "",
    callToAction: raw.callToAction || "Call today!",
    address: raw.address || "",
    hours: Array.isArray(raw.hours) ? raw.hours : [],
    hashtags: Array.isArray(raw.hashtags) ? raw.hashtags : [],
    voiceId: raw.voiceId || "",
  };
  const inBrand = (f) => (f ? path.join(dir, "brand", path.basename(f)) : null);
  const logoFile = inBrand(brand.logo);
  const fontFile = inBrand(brand.fontFile);
  return {
    brand,
    dir,
    logoFile: logoFile && fs.existsSync(logoFile) ? logoFile : null,
    fontFile: fontFile && fs.existsSync(fontFile) ? fontFile : null,
  };
};
