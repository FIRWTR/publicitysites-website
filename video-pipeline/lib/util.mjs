import { execFile, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const CLIENTS = path.join(ROOT, "clients");
export const CACHE = path.join(ROOT, ".cache");
export const ASSETS = path.join(ROOT, "assets");

export const TEMPLATES = ["promo", "testimonial", "spotlight", "evergreen"];

const run = promisify(execFile);

/** Runs ffmpeg quietly and throws a readable error if it fails. */
export const ffmpeg = async (args) => {
  try {
    await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { maxBuffer: 1 << 26 });
  } catch (err) {
    throw new Error(`ffmpeg failed: ${(err.stderr || err.message).toString().trim().split("\n").slice(-3).join(" | ")}`);
  }
};

/** Length of an audio or video file in seconds. */
export const mediaDuration = async (file) => {
  const { stdout } = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
  return Number.parseFloat(stdout.trim());
};

export const hasCommand = (cmd) => {
  try {
    execFileSync(process.platform === "win32" ? "where" : "which", [cmd], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
};

export const slugify = (text, max = 40) =>
  text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/, "") || "short";

export const hash = (text) => createHash("sha1").update(text).digest("hex").slice(0, 12);

export const ensureDir = (dir) => {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

export const today = () => new Date().toISOString().slice(0, 10);

export const log = (msg) => console.log(`  ${msg}`);
