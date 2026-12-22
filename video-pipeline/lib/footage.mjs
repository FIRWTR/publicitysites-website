import fs from "node:fs";
import path from "node:path";
import { ffmpeg, log, mediaDuration } from "./util.mjs";

const IMAGE = [".jpg", ".jpeg", ".png", ".webp"];
const VIDEO = [".mp4", ".mov", ".m4v", ".webm", ".mkv"];

/** Every usable photo and clip in the client's footage folder, in name order. */
export const listFootage = (footageDir) => {
  if (!fs.existsSync(footageDir)) return [];
  return fs
    .readdirSync(footageDir)
    .filter((f) => !f.startsWith("."))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((f) => ({ file: path.join(footageDir, f), ext: path.extname(f).toLowerCase() }))
    .filter((f) => IMAGE.includes(f.ext) || VIDEO.includes(f.ext))
    .map((f) => ({ file: f.file, type: VIDEO.includes(f.ext) ? "video" : "image" }));
};

/**
 * Picks footage for one short.
 * - `only` (from --footage a.jpg,b.mp4) uses exactly those files, in that order
 * - otherwise takes the first `count` files, or a random set with --shuffle
 */
export const pickFootage = (footageDir, { count, only, shuffle }) => {
  const all = listFootage(footageDir);
  if (only?.length) {
    return only.map((name) => {
      const hit = all.find((f) => path.basename(f.file) === name);
      if (!hit) throw new Error(`--footage: "${name}" is not in ${footageDir}`);
      return hit;
    });
  }
  const pool = shuffle ? [...all].sort(() => Math.random() - 0.5) : all;
  return pool.slice(0, count);
};

/**
 * Gets footage ready for the render with FFmpeg: crops to fill the frame,
 * trims clips to the time they will be on screen, strips their audio and
 * compresses them. Raw phone footage renders slowly and unreliably; this
 * makes every input small and predictable.
 */
export const prepareFootage = async (picked, { jobDir, jobRel, width, height, slotSec }) => {
  const out = [];
  for (let i = 0; i < picked.length; i++) {
    const item = picked[i];
    if (item.type === "video") {
      const name = `media-${i + 1}.mp4`;
      const length = await mediaDuration(item.file);
      // Skip the first moments of longer clips, which are usually the camera settling.
      const start = length > slotSec + 2 ? Math.min(1, length - slotSec - 1) : 0;
      await ffmpeg([
        "-ss", String(start), "-i", item.file, "-t", String(slotSec + 0.5),
        "-vf", `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},fps=30`,
        "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        path.join(jobDir, name),
      ]);
      out.push({ type: "video", src: `${jobRel}/${name}` });
    } else {
      const name = `media-${i + 1}.jpg`;
      // 20% oversize leaves room for the slow zoom without going soft.
      const w = Math.round(width * 1.2);
      const h = Math.round(height * 1.2);
      await ffmpeg([
        "-i", item.file,
        "-vf", `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}`,
        "-frames:v", "1", "-q:v", "3",
        path.join(jobDir, name),
      ]);
      out.push({ type: "image", src: `${jobRel}/${name}` });
    }
  }
  if (out.length) log(`Footage: ${picked.map((p) => path.basename(p.file)).join(", ")}`);
  else log("No footage found in the client's footage folder, so using a brand-color background.");
  return out;
};
