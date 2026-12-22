import fs from "node:fs";
import path from "node:path";
import { CACHE, ensureDir, log, slugify } from "./util.mjs";

const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const WEIGHTS = [400, 600, 800];

const fetchCss = async (query) => {
  const res = await fetch(`https://fonts.googleapis.com/css2?family=${query}`, { headers: { "user-agent": UA } });
  return res.ok ? res.text() : null;
};

/**
 * Downloads a Google Font by name, once, into .cache/fonts. After that,
 * renders work offline and every render uses the exact same font files.
 * Returns [{ file, weight }] or [] if the font could not be found.
 */
export const getGoogleFont = async (family) => {
  if (!family) return [];
  const dir = ensureDir(path.join(CACHE, "fonts"));
  const manifest = path.join(dir, `${slugify(family)}.json`);
  if (fs.existsSync(manifest)) {
    const cached = JSON.parse(fs.readFileSync(manifest, "utf8"));
    if (cached.every((f) => fs.existsSync(f.file))) return cached;
  }
  try {
    const name = encodeURIComponent(family).replace(/%20/g, "+");
    let css = await fetchCss(`${name}:wght@${WEIGHTS.join(";")}`);
    let singleWeight = false;
    if (!css) {
      // Display fonts often come in one weight only.
      css = await fetchCss(name);
      singleWeight = true;
    }
    if (!css) throw new Error("not found on Google Fonts");
    const faces = [];
    const blocks = css.matchAll(/\/\* latin \*\/\s*@font-face\s*{[^}]*?font-weight:\s*([\d ]+);[^}]*?src:\s*url\(([^)]+)\)/g);
    for (const [, weight, url] of blocks) {
      const file = path.join(dir, `${slugify(family)}-${weight.trim().replace(/\s+/g, "-")}.woff2`);
      const res = await fetch(url);
      if (!res.ok) throw new Error(`download failed (${res.status})`);
      fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
      // A one-weight font covers every weight, so the browser never fakes a bold.
      faces.push({ file, weight: singleWeight ? "100 900" : weight.trim() });
    }
    if (faces.length === 0) throw new Error("no usable font files");
    fs.writeFileSync(manifest, JSON.stringify(faces));
    return faces;
  } catch (err) {
    log(`Could not download the font "${family}" (${err.message}). Using a standard font instead.`);
    return [];
  }
};
