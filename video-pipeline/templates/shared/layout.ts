import { useVideoConfig } from "remotion";

/**
 * Safe margins. On vertical video the platforms draw their own UI on top:
 * username and caption at the bottom, like/comment/share buttons on the
 * right, search and tabs at the top. Nothing important goes outside this box.
 * Numbers are for a 1080x1920 frame and scale with the frame.
 */
export const useLayout = () => {
  const { width, height } = useVideoConfig();
  const vertical = height > width;
  // `u` is one design pixel. Templates are drawn as if the short side is 1080.
  const u = Math.min(width, height) / 1080;
  const safe = vertical
    ? { top: 230 * u, bottom: 420 * u, left: 64 * u, right: 150 * u }
    : { top: 64 * u, bottom: 90 * u, left: 96 * u, right: 96 * u };
  return { width, height, vertical, u, safe };
};
