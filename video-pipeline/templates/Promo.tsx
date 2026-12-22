import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { useLayout } from "./shared/layout";
import { Shell } from "./shared/ui";
import type { ShortProps } from "./shared/types";

/**
 * PROMO
 * Big hook text up front, then 3 to 5 clips or photos with captions,
 * then the CTA end card.
 */

const HookTitle: React.FC<{ props: ShortProps; fontFamily: string }> = ({ props, fontFamily }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { u, safe } = useLayout();
  const hook = props.segments.find((s) => s.kind === "hook");
  if (!hook) return null;
  const { voStartSec } = props.timing;
  const hookWords = props.words.filter((w) => w.start < hook.end - 0.01);
  const endFrame = Math.round((voStartSec + hook.end + 0.25) * fps);
  if (frame > endFrame + 8) return null;
  const exit = interpolate(frame, [endFrame, endFrame + 8], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        paddingTop: safe.top,
        paddingBottom: safe.bottom,
        paddingLeft: safe.left,
        paddingRight: safe.right,
        opacity: exit,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: `${10 * u}px ${38 * u}px`,
          fontFamily,
          fontWeight: 800,
          fontSize: 118 * u,
          lineHeight: 1.05,
          textTransform: "uppercase",
          textAlign: "center",
        }}
      >
        {hookWords.map((w, i) => {
          // Each word lands just as it is spoken.
          const start = Math.round((voStartSec + w.start) * fps) - 2;
          const s = spring({ frame: frame - start, fps, config: { damping: 13, stiffness: 200 } });
          const last = i === hookWords.length - 1;
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                transform: `scale(${interpolate(s, [0, 1], [1.6, 1])}) rotate(${(1 - s) * -6}deg)`,
                opacity: Math.min(1, s * 2),
                color: last ? props.brand.colors.accent : "#FFFFFF",
                WebkitTextStroke: `${12 * u}px rgba(0,0,0,0.85)`,
                paintOrder: "stroke fill",
                textShadow: `0 ${8 * u}px ${24 * u}px rgba(0,0,0,0.6)`,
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

export const Promo: React.FC<ShortProps> = (props) => {
  const hookEnd = props.segments.find((s) => s.kind === "hook")?.end ?? 0;
  return (
    <Shell props={props} captions={{ variant: "pop", lift: 60, hideBeforeSec: hookEnd + 0.2 }}>
      {({ fontFamily }) => <HookTitle props={props} fontFamily={fontFamily} />}
    </Shell>
  );
};
