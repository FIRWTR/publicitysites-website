import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { useLayout } from "./shared/layout";
import { Shell } from "./shared/ui";
import type { ShortProps } from "./shared/types";

/**
 * SPOTLIGHT
 * Features one person or product. Their footage fills the screen and a
 * lower-third title bar names them. Captions sit just above the bar.
 */

const LowerThird: React.FC<{ props: ShortProps; fontFamily: string; outroFrame: number }> = ({ props, fontFamily, outroFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { u, safe } = useLayout();
  const { colors } = props.brand;
  const enter = spring({ frame: frame - 30, fps, config: { damping: 200 }, durationInFrames: 16 });
  const text = spring({ frame: frame - 38, fps, config: { damping: 200 }, durationInFrames: 14 });
  const exit = interpolate(frame, [outroFrame - 10, outroFrame - 2], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const title = props.extras.title || props.brand.name;
  const subtitle = props.extras.subtitle || props.brand.tagline || "";
  return (
    <div
      style={{
        position: "absolute",
        left: safe.left,
        right: safe.right,
        bottom: safe.bottom + 10 * u,
        opacity: exit,
        fontFamily,
        display: "flex",
      }}
    >
      {/* Accent bar that the title slides out from */}
      <div style={{ width: 14 * u, background: colors.accent, borderRadius: 4 * u, transform: `scaleY(${enter})` }} />
      <div style={{ overflow: "hidden" }}>
        <div
          style={{
            transform: `translateX(${(1 - enter) * -100}%)`,
            background: colors.primary,
            padding: `${24 * u}px ${40 * u}px`,
            borderRadius: `0 ${12 * u}px ${12 * u}px 0`,
            boxShadow: "0 10px 30px rgba(0,0,0,0.4)",
          }}
        >
          <div style={{ color: colors.text, fontWeight: 800, fontSize: 74 * u, lineHeight: 1.1, opacity: text }}>{title}</div>
          {subtitle ? (
            <div style={{ color: colors.accent, fontWeight: 600, fontSize: 46 * u, marginTop: 6 * u, opacity: text }}>{subtitle}</div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export const Spotlight: React.FC<ShortProps> = (props) => (
  <Shell props={props} captions={{ variant: "pop", lift: 300 }} dim={0.25}>
    {({ fontFamily, outroFrame }) => <LowerThird props={props} fontFamily={fontFamily} outroFrame={outroFrame} />}
  </Shell>
);
