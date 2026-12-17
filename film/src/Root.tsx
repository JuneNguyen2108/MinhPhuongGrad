import React from "react";
import { Composition } from "remotion";
import { INTRO, Opening, PERIOD } from "./Film";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Portrait" component={Opening} durationInFrames={INTRO + PERIOD} fps={30} width={1080} height={2100} />
    <Composition id="Landscape" component={Opening} durationInFrames={INTRO + PERIOD} fps={30} width={1920} height={1080} />
  </>
);
