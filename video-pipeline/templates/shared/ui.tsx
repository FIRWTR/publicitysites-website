import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Audio, Video } from "@remotion/media";
import { buildPages, speechRanges } from "./captions";
import { useBrandFont } from "./font";
import { useLayout } from "./layout";
import type { Brand, Media, ShortProps, Word } from "./types";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ---------------------------------------------------------------- Logo

export const Logo: React.FC<{ brand: Brand; logoSrc: string | null; size: number }> = ({ brand, logoSrc, size }) => {
  if (logoSrc) {
    return <Img src={staticFile(logoSrc)} style={{ width: size, height: size, objectFit: "contain" }} />;
  }
  const initials = brand.name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        background: brand.colors.secondary,
        color: brand.colors.background,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontWeight: 800,
        fontSize: size * 0.42,
      }}
    >
      {initials}
    </div>
  );
};

// ---------------------------------------------------------------- Background footage

const MediaSlot: React.FC<{ item: Media; index: number; frames: number }> = ({ item, index, frames }) => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, 10], [0, 1], clamp);
  // Slow push in or pull out on photos so they never sit still.
  const zoomIn = index % 2 === 0;
  const scale = interpolate(frame, [0, frames], zoomIn ? [1.04, 1.16] : [1.16, 1.04], clamp);
  const fill: React.CSSProperties = { width: "100%", height: "100%", objectFit: "cover" };
  return (
    <AbsoluteFill style={{ opacity: index === 0 ? 1 : fade }}>
      {item.type === "video" ? (
        <Video src={staticFile(item.src)} muted loop style={fill} />
      ) : (
        <Img src={staticFile(item.src)} style={{ ...fill, transform: `scale(${scale})` }} />
      )}
    </AbsoluteFill>
  );
};

/**
 * Plays the client's clips and photos back to back, sharing the time evenly.
 * With no footage it falls back to an animated brand-color gradient.
 * `dim` darkens the footage so text on top stays readable.
 */
export const Background: React.FC<{ media: Media[]; brand: Brand; endFrame: number; dim?: number; blur?: number }> = ({
  media,
  brand,
  endFrame,
  dim = 0.35,
  blur = 0,
}) => {
  const frame = useCurrentFrame();
  const { u } = useLayout();
  const slot = media.length > 0 ? Math.ceil(endFrame / media.length) : 0;
  const angle = 140 + Math.sin(frame / 60) * 25;
  return (
    <AbsoluteFill style={{ background: brand.colors.background }}>
      {media.length === 0 ? (
        <AbsoluteFill
          style={{ background: `linear-gradient(${angle}deg, ${brand.colors.primary}, ${brand.colors.background} 70%)` }}
        />
      ) : (
        <AbsoluteFill style={{ filter: blur ? `blur(${blur * u}px)` : undefined, transform: blur ? "scale(1.08)" : undefined }}>
          {media.map((item, i) => (
            // Each slot runs 10 frames long so the next one can fade in over it.
            <Sequence key={i} from={i * slot} durationInFrames={slot + 10} premountFor={30}>
              <MediaSlot item={item} index={i} frames={slot + 10} />
            </Sequence>
          ))}
        </AbsoluteFill>
      )}
      <AbsoluteFill
        style={{
          background: `linear-gradient(180deg, rgba(0,0,0,${dim + 0.15}) 0%, rgba(0,0,0,${dim * 0.6}) 35%, rgba(0,0,0,${dim * 0.6}) 60%, rgba(0,0,0,${dim + 0.3}) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- Captions

type CaptionOptions = {
  /** "pop": 2 to 3 big words at a time. "quote": a line at a time, words light up as spoken. */
  variant?: "pop" | "quote";
  /** Extra distance above the bottom safe margin, in design pixels. */
  lift?: number;
  /** Center vertically instead of sitting in the lower third. */
  center?: boolean;
  /** Hide captions before this many seconds into the voiceover (used while a hook title is on screen). */
  hideBeforeSec?: number;
};
type CaptionTiming = { voStartSec: number; outroStartSec: number };

export const Captions: React.FC<
  CaptionOptions & CaptionTiming & { words: Word[]; brand: Brand; fontFamily: string }
> = ({ words, voStartSec, outroStartSec, brand, fontFamily, variant = "pop", lift = 40, center = false, hideBeforeSec = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { u, safe, vertical } = useLayout();
  const quote = variant === "quote";
  const pages = useMemo(
    () => (quote ? buildPages(words, 6, vertical ? 26 : 44) : buildPages(words, 3, vertical ? 18 : 28)),
    [words, quote, vertical],
  );
  const t = frame / fps - voStartSec;
  const page = pages.find((p) => t >= p.start && t < p.end);
  if (!page || t < hideBeforeSec) return null;
  // Once the end card is up, captions always sit low so they clear the card.
  if (frame / fps >= outroStartSec) {
    center = false;
    lift = 40;
  }

  const pageFrame = frame - Math.round((voStartSec + page.start) * fps);
  const enter = spring({ frame: pageFrame, fps, config: { damping: 200 }, durationInFrames: 6 });
  const size = (quote ? 74 : 84) * u;

  return (
    <AbsoluteFill
      style={{
        justifyContent: center ? "center" : "flex-end",
        alignItems: "center",
        paddingLeft: safe.left,
        paddingRight: safe.right,
        paddingTop: safe.top,
        paddingBottom: center ? safe.bottom : safe.bottom + lift * u,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: `${size * 0.08}px ${size * 0.36}px`,
          transform: `scale(${interpolate(enter, [0, 1], [0.86, 1])})`,
          opacity: enter,
          fontFamily,
          fontWeight: 800,
          fontSize: size,
          lineHeight: 1.12,
          textTransform: quote ? "none" : "uppercase",
          textAlign: "center",
        }}
      >
        {page.words.map((w, i) => {
          const active = t >= w.start && t < w.end;
          const spoken = t >= w.start;
          const wordFrame = frame - Math.round((voStartSec + w.start) * fps);
          const pop = active ? spring({ frame: wordFrame, fps, config: { damping: 12, stiffness: 220 }, durationInFrames: 8 }) : 0;
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                color: active ? brand.colors.accent : "#FFFFFF",
                opacity: quote && !spoken ? 0.35 : 1,
                // A small lift, not a big scale, so long words never crowd their neighbors.
                transform: `translateY(${-pop * size * 0.06}px) scale(${1 + pop * 0.04})`,
                WebkitTextStroke: `${size * 0.08}px rgba(0,0,0,0.85)`,
                paintOrder: "stroke fill",
                textShadow: `0 ${size * 0.05}px ${size * 0.14}px rgba(0,0,0,0.55)`,
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- Branded intro

/** A half-second logo sting that wipes away to reveal the video. */
export const Intro: React.FC<{ brand: Brand; logoSrc: string | null; fontFamily: string }> = ({ brand, logoSrc, fontFamily }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const { u } = useLayout();
  if (frame > 26) return null;
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 180 } });
  const exit = interpolate(frame, [13, 25], [0, 1], { ...clamp, easing: Easing.bezier(0.7, 0, 0.3, 1) });
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(160deg, ${brand.colors.primary}, ${brand.colors.background})`,
        transform: `translateY(${-exit * height}px)`,
        justifyContent: "center",
        alignItems: "center",
        gap: 28 * u,
      }}
    >
      <div style={{ transform: `scale(${pop})` }}>
        <Logo brand={brand} logoSrc={logoSrc} size={300 * u} />
      </div>
      <div style={{ fontFamily, fontWeight: 800, fontSize: 64 * u, color: brand.colors.text, opacity: pop, textAlign: "center", padding: `0 ${80 * u}px` }}>
        {brand.name}
      </div>
    </AbsoluteFill>
  );
};

/** Small logo that stays in the top corner for the whole video. */
export const Watermark: React.FC<{ brand: Brand; logoSrc: string | null; fontFamily: string; hideFrom: number }> = ({
  brand,
  logoSrc,
  fontFamily,
  hideFrom,
}) => {
  const frame = useCurrentFrame();
  const { u, safe } = useLayout();
  const opacity = interpolate(frame, [22, 32, hideFrom - 6, hideFrom], [0, 1, 1, 0], clamp);
  return (
    <div
      style={{
        position: "absolute",
        top: safe.top,
        left: safe.left,
        display: "flex",
        alignItems: "center",
        gap: 16 * u,
        opacity,
        fontFamily,
        fontWeight: 600,
        fontSize: 34 * u,
        color: "#FFFFFF",
        textShadow: "0 2px 12px rgba(0,0,0,0.6)",
      }}
    >
      <Logo brand={brand} logoSrc={logoSrc} size={84 * u} />
      {brand.name}
    </div>
  );
};

// ---------------------------------------------------------------- Branded outro (CTA end card)

export const Outro: React.FC<{ brand: Brand; logoSrc: string | null; fontFamily: string; startFrame: number }> = ({
  brand,
  logoSrc,
  fontFamily,
  startFrame,
}) => {
  const frame = useCurrentFrame() - startFrame;
  const { fps, height } = useVideoConfig();
  const { u, safe, vertical } = useLayout();
  if (frame < 0) return null;
  const slide = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 14 });
  const item = (delay: number) => {
    const s = spring({ frame: frame - delay, fps, config: { damping: 16, stiffness: 160 } });
    return { opacity: s, transform: `translateY(${(1 - s) * 40 * u}px)` };
  };
  const pulse = 1 + Math.sin(Math.max(0, frame - 20) / 5) * 0.025;
  return (
    <AbsoluteFill
      style={{
        transform: `translateY(${(1 - slide) * height}px)`,
        background: `linear-gradient(170deg, ${brand.colors.primary} 0%, ${brand.colors.background} 85%)`,
        fontFamily,
        color: brand.colors.text,
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        gap: (vertical ? 44 : 20) * u,
        paddingTop: safe.top,
        // Leave the lower third free for captions and the platform's own UI.
        paddingBottom: safe.bottom + (vertical ? 170 : 120) * u,
        paddingLeft: safe.left,
        paddingRight: safe.right,
      }}
    >
      <div style={item(4)}>
        <Logo brand={brand} logoSrc={logoSrc} size={(vertical ? 340 : 230) * u} />
      </div>
      <div style={{ ...item(8), fontWeight: 800, fontSize: (vertical ? 88 : 74) * u, lineHeight: 1.1 }}>{brand.name}</div>
      <div
        style={{
          ...item(12),
          transform: `${item(12).transform} scale(${pulse})`,
          background: brand.colors.accent,
          color: brand.colors.background,
          fontWeight: 800,
          fontSize: (vertical ? 70 : 60) * u,
          padding: `${26 * u}px ${54 * u}px`,
          borderRadius: 999,
          boxShadow: "0 12px 40px rgba(0,0,0,0.35)",
        }}
      >
        {brand.callToAction}
      </div>
      <div style={{ ...item(17), fontWeight: 800, fontSize: (vertical ? 84 : 70) * u }}>{brand.phone}</div>
      <div style={{ ...item(21), fontWeight: 600, fontSize: (vertical ? 54 : 44) * u, opacity: Number(item(21).opacity) * 0.9 }}>
        {brand.website}
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- Audio

const MUSIC_FULL = 0.5; // music level when nobody is talking
const MUSIC_DUCKED = 0.1; // music level under the voiceover
const DUCK_RAMP = 0.35; // seconds to ease between the two

/** Voiceover, music that ducks under the voice, and a whoosh on the intro and end card. */
export const AudioLayer: React.FC<{ props: ShortProps }> = ({ props }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const { voiceoverSrc, musicSrc, sfxSrc, words, timing } = props;
  const ranges = useMemo(() => speechRanges(words), [words]);

  const t = frame / fps - timing.voStartSec;
  let distance = Infinity; // seconds to the nearest speech
  for (const r of ranges) {
    if (t >= r.start && t <= r.end) distance = 0;
    else distance = Math.min(distance, t < r.start ? r.start - t : t - r.end);
  }
  const duck = voiceoverSrc ? interpolate(distance, [0, DUCK_RAMP], [1, 0], clamp) : 0;
  const fadeIn = interpolate(frame, [0, 10], [0, 1], clamp);
  const fadeOut = interpolate(frame, [durationInFrames - 20, durationInFrames - 1], [1, 0], clamp);
  const musicVolume = interpolate(duck, [0, 1], [MUSIC_FULL, MUSIC_DUCKED]) * fadeIn * fadeOut;

  return (
    <>
      {musicSrc ? <Audio src={staticFile(musicSrc)} loop volume={musicVolume} /> : null}
      {voiceoverSrc ? (
        <Sequence from={Math.round(timing.voStartSec * fps)} layout="none">
          <Audio src={staticFile(voiceoverSrc)} />
        </Sequence>
      ) : null}
      {sfxSrc ? (
        <>
          <Sequence from={8} layout="none">
            <Audio src={staticFile(sfxSrc)} volume={0.5} />
          </Sequence>
          <Sequence from={Math.max(0, Math.round(timing.outroStartSec * fps) - 4)} layout="none">
            <Audio src={staticFile(sfxSrc)} volume={0.5} />
          </Sequence>
        </>
      ) : null}
    </>
  );
};

// ---------------------------------------------------------------- Shell

/**
 * Everything the four templates share, in one wrapper:
 * footage, captions, corner logo, intro, CTA end card and audio.
 * A template only supplies what makes it different, as `children`.
 */
export const Shell: React.FC<{
  props: ShortProps;
  captions?: CaptionOptions;
  dim?: number;
  blur?: number;
  children: (ctx: { fontFamily: string; outroFrame: number }) => React.ReactNode;
}> = ({ props, captions, dim, blur, children }) => {
  const { fps } = useVideoConfig();
  const fontFamily = useBrandFont(props.brand, props.fonts);
  const outroFrame = Math.round(props.timing.outroStartSec * fps);
  return (
    <AbsoluteFill style={{ background: props.brand.colors.background, fontFamily }}>
      <Background media={props.media} brand={props.brand} endFrame={outroFrame + 15} dim={dim} blur={blur} />
      {children({ fontFamily, outroFrame })}
      <Watermark brand={props.brand} logoSrc={props.logoSrc} fontFamily={fontFamily} hideFrom={outroFrame} />
      <Outro brand={props.brand} logoSrc={props.logoSrc} fontFamily={fontFamily} startFrame={outroFrame} />
      <Captions words={props.words} voStartSec={props.timing.voStartSec} outroStartSec={props.timing.outroStartSec} brand={props.brand} fontFamily={fontFamily} {...captions} />
      <Intro brand={props.brand} logoSrc={props.logoSrc} fontFamily={fontFamily} />
      <AudioLayer props={props} />
    </AbsoluteFill>
  );
};
