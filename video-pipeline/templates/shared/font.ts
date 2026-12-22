import { useEffect, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import type { Brand } from "./types";

const FALLBACK = 'Inter, "Helvetica Neue", Arial, sans-serif';

const addStylesheet = (href: string) =>
  new Promise<boolean>((resolve) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.onload = () => resolve(true);
    link.onerror = () => resolve(false);
    document.head.appendChild(link);
  });

/**
 * Loads the brand font and holds the render until it is ready.
 * - normally new-short has already downloaded the font files and passes them in
 * - in Remotion Studio (no files passed) brand.font is loaded from Google Fonts by name
 * - if nothing loads within 8 seconds we carry on with a system font
 */
export const useBrandFont = (brand: Brand, fonts: { src: string; weight: string }[]): string => {
  const [handle] = useState(() => delayRender("Loading brand font"));

  useEffect(() => {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      continueRender(handle);
    };
    const timer = setTimeout(finish, 8000);

    (async () => {
      try {
        if (fonts.length > 0) {
          await Promise.all(
            fonts.map(async (f) => {
              const face = new FontFace("BrandFont", `url("${staticFile(f.src)}")`, { weight: f.weight });
              await face.load();
              document.fonts.add(face);
            }),
          );
        } else if (brand.font) {
          const family = encodeURIComponent(brand.font).replace(/%20/g, "+");
          const base = `https://fonts.googleapis.com/css2?family=${family}`;
          // Some fonts only ship one weight, so retry without the weight list.
          const ok = await addStylesheet(`${base}:wght@400;600;800&display=block`);
          if (!ok) await addStylesheet(`${base}&display=block`);
          await Promise.all([400, 600, 800].map((w) => document.fonts.load(`${w} 40px "${brand.font}"`)));
        }
      } catch {
        // Fall back to the system font.
      }
      finish();
    })();

    return () => clearTimeout(timer);
  }, [brand.font, fonts, handle]);

  return fonts.length > 0 ? `"BrandFont", ${FALLBACK}` : `"${brand.font}", ${FALLBACK}`;
};
