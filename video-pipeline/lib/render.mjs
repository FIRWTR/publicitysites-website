import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { CACHE, ROOT, ensureDir, ffmpeg, hash } from "./util.mjs";

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

/**
 * Builds the Remotion project once and reuses it until a template changes.
 * Each short then drops its own audio and footage into the build's
 * public/jobs/<id> folder, so a batch of 20 shorts only builds once.
 */
let bundlePromise = null;
export const getBundle = () => {
  bundlePromise ??= (async () => {
    const sources = [...walk(path.join(ROOT, "src")), ...walk(path.join(ROOT, "templates"))];
    const stamp = hash(sources.map((f) => `${f}:${fs.statSync(f).mtimeMs}:${fs.statSync(f).size}`).join("|"));
    const dir = path.join(CACHE, "bundle");
    const stampFile = path.join(dir, ".stamp");
    if (fs.existsSync(stampFile) && fs.readFileSync(stampFile, "utf8") === stamp) return dir;
    fs.rmSync(dir, { recursive: true, force: true });
    ensureDir(dir);
    console.log("  Building templates (first run, or a template changed)...");
    await bundle({ entryPoint: path.join(ROOT, "src", "index.ts"), outDir: dir, publicDir: path.join(ROOT, "public") });
    fs.writeFileSync(stampFile, stamp);
    return dir;
  })();
  return bundlePromise;
};

/** Folder a short's assets go in. Returns the real path and the path templates use. */
export const jobFolder = async (jobId) => {
  const serveUrl = await getBundle();
  const jobRel = `jobs/${jobId}`;
  const jobDir = path.join(serveUrl, "public", jobRel);
  fs.rmSync(jobDir, { recursive: true, force: true });
  ensureDir(jobDir);
  return { jobDir, jobRel };
};

export const renderShort = async ({ compositionId, inputProps, outFile, onProgress }) => {
  const serveUrl = await getBundle();
  const browserExecutable = process.env.BROWSER_EXECUTABLE || undefined;
  const composition = await selectComposition({ serveUrl, id: compositionId, inputProps, browserExecutable, logLevel: "error" });
  const raw = outFile.replace(/\.mp4$/, ".render.mp4");
  await renderMedia({
    serveUrl,
    composition,
    inputProps,
    codec: "h264",
    crf: 20, // visually clean, a 20s short lands around 5 to 10 MB
    pixelFormat: "yuv420p",
    imageFormat: "jpeg",
    jpegQuality: 90,
    audioCodec: "aac",
    outputLocation: raw,
    browserExecutable,
    logLevel: "error",
    onProgress: ({ progress }) => onProgress?.(progress),
  });
  // Move the index to the front of the file so it starts playing instantly when uploaded or previewed.
  await ffmpeg(["-i", raw, "-c", "copy", "-movflags", "+faststart", outFile]);
  fs.rmSync(raw);
  return { width: composition.width, height: composition.height, frames: composition.durationInFrames };
};
