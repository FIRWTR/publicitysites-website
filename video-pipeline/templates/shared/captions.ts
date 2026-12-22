import type { Word } from "./types";

export type CaptionPage = { words: Word[]; start: number; end: number };

/**
 * Groups words into short caption "pages" (2 to 3 words for shorts) that are
 * shown one at a time. A page ends early at punctuation or a pause, so the
 * captions break where the speaker does.
 */
export const buildPages = (words: Word[], maxWords = 3, maxChars = 18): CaptionPage[] => {
  const pages: CaptionPage[] = [];
  let current: Word[] = [];
  const flush = () => {
    if (current.length === 0) return;
    pages.push({ words: current, start: current[0].start, end: current[current.length - 1].end });
    current = [];
  };
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const chars = current.reduce((n, c) => n + c.text.length + 1, 0) + w.text.length;
    if (current.length > 0 && (current.length >= maxWords || chars > maxChars)) flush();
    current.push(w);
    const next = words[i + 1];
    const endsSentence = /[.!?]$/.test(w.text);
    const endsClause = /[,;:]$/.test(w.text) && current.length >= 2;
    const pause = next ? next.start - w.end > 0.45 : false;
    if (endsSentence || endsClause || pause) flush();
  }
  flush();
  // Keep each page on screen until the next one starts (no flicker in short gaps).
  for (let i = 0; i < pages.length; i++) {
    const next = pages[i + 1];
    pages[i].end = next ? Math.min(next.start, pages[i].end + 0.6) : pages[i].end + 0.5;
  }
  return pages;
};

/** Merged stretches of speech, used to duck the music under the voice. */
export const speechRanges = (words: Word[], joinGap = 0.7): { start: number; end: number }[] => {
  const out: { start: number; end: number }[] = [];
  for (const w of words) {
    const last = out[out.length - 1];
    if (last && w.start - last.end <= joinGap) last.end = Math.max(last.end, w.end);
    else out.push({ start: w.start, end: w.end });
  }
  return out;
};
