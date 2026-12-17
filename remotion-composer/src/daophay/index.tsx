import { registerRoot, Composition } from "remotion";
import React from "react";
import { DaoPhay, TOTAL_FRAMES } from "./DaoPhay";

const Root: React.FC = () => (
  <Composition
    id="DaoPhay"
    component={DaoPhay}
    durationInFrames={TOTAL_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);

registerRoot(Root);
