import type { ShortProps, TemplateName, Word } from "./types";

// Sample content so every template shows something in `npm run studio`
// without any client files. Real videos get their props from new-short.

const fakeWords = (text: string): Word[] => {
  let t = 0;
  return text.split(/\s+/).map((w) => {
    const d = 0.16 + w.length * 0.045;
    const word = { text: w, start: t, end: t + d };
    t += d + (/[.!?]$/.test(w) ? 0.3 : 0.05);
    return word;
  });
};

export const demoProps = (template: TemplateName): ShortProps => {
  const hook = "Your neighbors already know.";
  const body = "Fresh every day. Family owned. Right around the corner.";
  const cta = "Call today!";
  const words = fakeWords(`${hook} ${body} ${cta}`);
  const n = (s: string) => s.split(/\s+/).length;
  const hookEnd = words[n(hook) - 1].end;
  const bodyEnd = words[n(hook) + n(body) - 1].end;
  const voEnd = words[words.length - 1].end;
  const voStartSec = 0.6;
  return {
    template,
    brand: {
      name: "Demo Business",
      tagline: "Your tagline here",
      colors: { primary: "#1F4E79", secondary: "#F2B134", accent: "#FFD23F", background: "#0E1B2A", text: "#FFFFFF" },
      font: "Poppins",
      logo: "logo.svg",
      phone: "(555) 555-0100",
      website: "example.com",
      callToAction: "Call today!",
      address: "123 Main Street, Your Town",
      hours: [
        { days: "Mon to Fri", hours: "9am to 6pm" },
        { days: "Saturday", hours: "10am to 4pm" },
        { days: "Sunday", hours: "Closed" },
      ],
    },
    logoSrc: null,
    fonts: [],
    hook,
    words,
    segments: [
      { kind: "hook", text: hook, start: 0, end: hookEnd },
      { kind: "body", text: body, start: hookEnd, end: bodyEnd },
      { kind: "cta", text: cta, start: bodyEnd, end: voEnd },
    ],
    voiceoverSrc: null,
    musicSrc: null,
    sfxSrc: null,
    media: [],
    extras: {
      quote: body,
      author: "Happy Customer",
      title: "Meet the Owner",
      subtitle: "Serving the neighborhood since 2005",
    },
    timing: { voStartSec, outroStartSec: voStartSec + bodyEnd, totalSec: voStartSec + voEnd + 2.5 },
  };
};
