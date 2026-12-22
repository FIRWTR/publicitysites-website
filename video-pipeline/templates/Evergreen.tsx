import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { useLayout } from "./shared/layout";
import { Shell } from "./shared/ui";
import type { ShortProps } from "./shared/types";

/**
 * EVERGREEN
 * The always-useful one: hours, location and contact info on cards.
 * Reads everything from brand.json, so it never goes out of date
 * unless the business details change.
 */

const Card: React.FC<{ index: number; label: string; accent: string; children: React.ReactNode }> = ({ index, label, accent, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { u, vertical } = useLayout();
  const s = spring({ frame: frame - 26 - index * 12, fps, config: { damping: 18, stiffness: 140 } });
  return (
    <div
      style={{
        opacity: s,
        transform: `translateY(${(1 - s) * 50 * u}px)`,
        background: "rgba(0,0,0,0.62)",
        borderLeft: `${10 * u}px solid ${accent}`,
        borderRadius: 16 * u,
        padding: `${(vertical ? 30 : 22) * u}px ${38 * u}px`,
        color: "#FFFFFF",
      }}
    >
      <div style={{ color: accent, fontWeight: 800, fontSize: 34 * u, letterSpacing: 4 * u, textTransform: "uppercase", marginBottom: 8 * u }}>
        {label}
      </div>
      {children}
    </div>
  );
};

const InfoCards: React.FC<{ props: ShortProps; fontFamily: string; outroFrame: number }> = ({ props, fontFamily, outroFrame }) => {
  const frame = useCurrentFrame();
  const { u, safe, vertical } = useLayout();
  const { brand } = props;
  const hide = interpolate(frame, [outroFrame - 8, outroFrame], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const k = vertical ? 1.3 : 1; // cards have more room on vertical video
  const big: React.CSSProperties = { fontWeight: 800, fontSize: 50 * k * u, lineHeight: 1.2 };
  const hours = (brand.hours ?? []).slice(0, 4);
  let i = 0;
  return (
    <AbsoluteFill
      style={{
        opacity: hide,
        fontFamily,
        paddingTop: safe.top + (vertical ? 130 : 110) * u,
        paddingLeft: safe.left,
        paddingRight: safe.right,
        display: "grid",
        gridTemplateColumns: vertical ? "1fr" : "1fr 1fr",
        alignContent: "start",
        gap: (vertical ? 30 : 22) * u,
      }}
    >
      {hours.length > 0 ? (
        <Card index={i++} label="Hours" accent={brand.colors.accent}>
          {hours.map((h, row) => (
            <div key={row} style={{ display: "flex", justifyContent: "space-between", gap: 30 * u, fontSize: 36 * k * u, fontWeight: 600, lineHeight: 1.35 }}>
              <span>{h.days}</span>
              <span style={{ fontWeight: 800, whiteSpace: "nowrap", textAlign: "right" }}>{h.hours}</span>
            </div>
          ))}
        </Card>
      ) : null}
      {brand.address ? (
        <Card index={i++} label="Find us" accent={brand.colors.accent}>
          <div style={{ ...big, fontSize: 42 * k * u }}>{brand.address}</div>
        </Card>
      ) : null}
      <Card index={i++} label="Call" accent={brand.colors.accent}>
        <div style={big}>{brand.phone}</div>
      </Card>
      <Card index={i++} label="Online" accent={brand.colors.accent}>
        <div style={{ ...big, fontSize: 42 * k * u }}>{brand.website}</div>
      </Card>
    </AbsoluteFill>
  );
};

export const Evergreen: React.FC<ShortProps> = (props) => (
  <Shell props={props} captions={{ variant: "pop", lift: 20 }} dim={0.5} blur={6}>
    {({ fontFamily, outroFrame }) => <InfoCards props={props} fontFamily={fontFamily} outroFrame={outroFrame} />}
  </Shell>
);
