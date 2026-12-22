export type TemplateName = "promo" | "testimonial" | "spotlight" | "evergreen";

/** Mirrors clients/<client>/brand/brand.json */
export type Brand = {
  name: string;
  tagline?: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    text: string;
  };
  /** A Google Font name, e.g. "Poppins". */
  font: string;
  /** Optional font file inside the brand folder, e.g. "MyFont.ttf". Wins over `font`. */
  fontFile?: string;
  /** Logo file inside the brand folder, e.g. "logo.png". */
  logo: string;
  phone: string;
  website: string;
  callToAction: string;
  address?: string;
  hours?: { days: string; hours: string }[];
  hashtags?: string[];
  /** ElevenLabs voice ID for this client. Falls back to ELEVENLABS_VOICE_ID. */
  voiceId?: string;
};

/** One spoken word. Times are seconds from the start of the voiceover. */
export type Word = { text: string; start: number; end: number };

/** A stretch of the script. Times are seconds from the start of the voiceover. */
export type Segment = { kind: "hook" | "body" | "cta"; text: string; start: number; end: number };

/** A photo or clip. `src` is a path inside the render's public folder. */
export type Media = { type: "image" | "video"; src: string };

export type ShortProps = {
  template: TemplateName;
  brand: Brand;
  logoSrc: string | null;
  /** Font files for the brand font, already downloaded. Empty = load by name or fall back. */
  fonts: { src: string; weight: string }[];
  hook: string;
  words: Word[];
  segments: Segment[];
  voiceoverSrc: string | null;
  musicSrc: string | null;
  sfxSrc: string | null;
  media: Media[];
  extras: {
    /** Testimonial */
    quote?: string;
    author?: string;
    /** Spotlight */
    title?: string;
    subtitle?: string;
  };
  timing: {
    /** When the voiceover starts. */
    voStartSec: number;
    /** When the CTA end card comes in. */
    outroStartSec: number;
    /** Full length of the video. */
    totalSec: number;
  };
};
