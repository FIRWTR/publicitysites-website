import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { useLayout } from "./shared/layout";
import { Shell } from "./shared/ui";
import type { ShortProps } from "./shared/types";

/**
 * TESTIMONIAL
 * A customer quote in the middle of the screen, lighting up word by word
 * as it is read, over blurred and darkened footage.
 */

const QuoteFrame: React.FC<{ props: ShortProps; fontFamily: string; outroFrame: number }> = ({ props, fontFamily, outroFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { u, safe, vertical } = useLayout();
  const mark = spring({ frame: frame - 16, fps, config: { damping: 12 } });
  const author = spring({ frame: frame - 34, fps, config: { damping: 200 } });
  const hide = interpolate(frame, [outroFrame - 8, outroFrame], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const name = props.extras.author || "A happy customer";
  return (
    <AbsoluteFill style={{ opacity: hide, fontFamily }}>
      {/* Opening quote mark */}
      <div
        style={{
          position: "absolute",
          top: safe.top + (vertical ? 170 : 60) * u,
          left: safe.left,
          fontSize: (vertical ? 360 : 240) * u,
          lineHeight: 0.8,
          fontWeight: 800,
          color: props.brand.colors.accent,
          transform: `scale(${mark})`,
          transformOrigin: "top left",
          fontFamily: "Georgia, serif",
        }}
      >
        “
      </div>
      {/* Who said it */}
      <div
        style={{
          position: "absolute",
          left: safe.left,
          right: safe.right,
          bottom: safe.bottom + (vertical ? 70 : 20) * u,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10 * u,
          opacity: author,
          transform: `translateY(${(1 - author) * 30 * u}px)`,
        }}
      >
        <div
          style={{
            background: "rgba(0,0,0,0.55)",
            borderLeft: `${10 * u}px solid ${props.brand.colors.accent}`,
            color: "#FFFFFF",
            fontWeight: 600,
            fontSize: 54 * u,
            padding: `${18 * u}px ${36 * u}px`,
            borderRadius: 10 * u,
          }}
        >
          {name}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Testimonial: React.FC<ShortProps> = (props) => (
  <Shell props={props} captions={{ variant: "quote", center: true }} dim={0.55} blur={14}>
    {({ fontFamily, outroFrame }) => <QuoteFrame props={props} fontFamily={fontFamily} outroFrame={outroFrame} />}
  </Shell>
);
