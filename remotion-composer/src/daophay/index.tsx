import { registerRoot, Composition } from "remotion";
import React from "react";
import { DaoPhay, TOTAL_FRAMES } from "./DaoPhay";
import { Test3D } from "./Test3D";

const Root: React.FC = () => (
  <>
  <Composition id="Test3D" component={Test3D} durationInFrames={60} fps={30} width={1080} height={1920} />
  <Composition
    id="DaoPhay"
    component={DaoPhay}
    durationInFrames={TOTAL_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
  </>
);

registerRoot(Root);
