import React from "react";
import { Composition, type CalculateMetadataFunction } from "remotion";
import { Promo } from "../templates/Promo";
import { Testimonial } from "../templates/Testimonial";
import { Spotlight } from "../templates/Spotlight";
import { Evergreen } from "../templates/Evergreen";
import { demoProps } from "../templates/shared/demo";
import type { ShortProps, TemplateName } from "../templates/shared/types";

export const FPS = 30;

// Every video's length comes from its voiceover, so the pipeline passes
// the final length in as a prop and we read it here.
const calculateMetadata: CalculateMetadataFunction<ShortProps> = ({ props }) => ({
  durationInFrames: Math.max(FPS, Math.ceil(props.timing.totalSec * FPS)),
});

const templates: { id: string; name: TemplateName; component: React.FC<ShortProps> }[] = [
  { id: "Promo", name: "promo", component: Promo },
  { id: "Testimonial", name: "testimonial", component: Testimonial },
  { id: "Spotlight", name: "spotlight", component: Spotlight },
  { id: "Evergreen", name: "evergreen", component: Evergreen },
];

// Each template is registered twice:
//   <Name>       1080x1920 vertical  (Reels, Shorts, TikTok)
//   <Name>-Wide  1920x1080 landscape (long-form YouTube, websites)
export const Root: React.FC = () => (
  <>
    {templates.map((t) => (
      <React.Fragment key={t.id}>
        <Composition
          id={t.id}
          component={t.component}
          width={1080}
          height={1920}
          fps={FPS}
          durationInFrames={FPS * 15}
          defaultProps={demoProps(t.name)}
          calculateMetadata={calculateMetadata}
        />
        <Composition
          id={`${t.id}-Wide`}
          component={t.component}
          width={1920}
          height={1080}
          fps={FPS}
          durationInFrames={FPS * 15}
          defaultProps={demoProps(t.name)}
          calculateMetadata={calculateMetadata}
        />
      </React.Fragment>
    ))}
  </>
);
