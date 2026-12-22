import fs from "node:fs";
import path from "node:path";
import { ASSETS, ensureDir, ffmpeg } from "./util.mjs";

// Stand-in assets so everything renders before any real files exist.
// Everything here is generated locally with FFmpeg, so it is free and
// has no licensing strings attached. Replace it all with real material.

const initials = (name) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export const placeholderLogoSvg = (brand) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <circle cx="256" cy="256" r="240" fill="${brand.colors.secondary}" stroke="${brand.colors.text}" stroke-width="16"/>
  <text x="256" y="256" text-anchor="middle" dominant-baseline="central" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="200" fill="${brand.colors.background}">${initials(brand.name)}</text>
</svg>
`;

const hex = (c) => c.replace("#", "0x");
const label = (text) =>
  `drawtext=text='${text}':fontcolor=white@0.85:fontsize=64:x=(w-text_w)/2:y=(h-text_h)/2:box=1:boxcolor=black@0.35:boxborderw=30`;

/** Three placeholder "photos" and one placeholder "clip" in the brand colors. */
export const makePlaceholderFootage = async (footageDir, brand) => {
  ensureDir(footageDir);
  const { primary, secondary, accent, background } = brand.colors;
  const pairs = [
    [primary, background],
    [secondary, primary],
    [accent, secondary],
  ];
  for (const [i, [a, b]] of pairs.entries()) {
    await ffmpeg([
      "-f", "lavfi", "-i", `gradients=s=1440x1920:c0=${hex(a)}:c1=${hex(b)}:x0=0:y0=0:x1=1440:y1=1920:d=1`,
      "-vf", label(`PLACEHOLDER PHOTO ${i + 1}`), "-frames:v", "1", "-q:v", "4",
      path.join(footageDir, `placeholder-${i + 1}.jpg`),
    ]);
  }
  await ffmpeg([
    "-f", "lavfi", "-i", `gradients=s=1080x1920:c0=${hex(primary)}:c1=${hex(accent)}:c2=${hex(background)}:n=3:speed=0.02:d=6:r=30`,
    "-vf", label("PLACEHOLDER CLIP"), "-c:v", "libx264", "-crf", "28", "-pix_fmt", "yuv420p",
    path.join(footageDir, "placeholder-4.mp4"),
  ]);
};

/** A simple four-chord synth bed and a whoosh, used until real music and effects are added. */
export const makePlaceholderAudio = async () => {
  const musicDir = ensureDir(path.join(ASSETS, "music"));
  const sfxDir = ensureDir(path.join(ASSETS, "sfx"));
  const chords = [
    [130.81, 164.81, 196.0, 261.63], // C
    [110.0, 164.81, 220.0, 261.63], // Am
    [87.31, 130.81, 174.61, 220.0], // F
    [98.0, 146.83, 196.0, 246.94], // G
  ];
  const inputs = chords.flatMap((notes) => [
    "-f", "lavfi", "-i",
    `aevalsrc='0.16*(${notes.map((f) => `sin(2*PI*${f}*t)`).join("+")})':d=4:s=44100`,
  ]);
  const shaped = chords.map((_, i) => `[${i}:a]afade=t=in:d=0.15,afade=t=out:st=3.8:d=0.2[c${i}]`).join(";");
  await ffmpeg([
    ...inputs,
    "-filter_complex",
    `${shaped};${chords.map((_, i) => `[c${i}]`).join("")}concat=n=4:v=0:a=1,aloop=loop=1:size=705600,tremolo=f=4:d=0.45,aecho=0.8:0.6:90:0.3,lowpass=f=2400,volume=1.6[out]`,
    "-map", "[out]", "-ac", "2", "-b:a", "128k",
    path.join(musicDir, "placeholder-bed.mp3"),
  ]);
  await ffmpeg([
    "-f", "lavfi", "-i", "anoisesrc=d=0.7:c=pink:a=0.7:r=44100",
    "-af", "highpass=f=500,lowpass=f=6000,aphaser=speed=2,afade=t=in:d=0.4:curve=exp,afade=t=out:st=0.45:d=0.25",
    "-ac", "2", "-b:a", "128k",
    path.join(sfxDir, "whoosh.mp3"),
  ]);
};
