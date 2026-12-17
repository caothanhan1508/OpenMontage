import { registerRoot, Composition } from "remotion";
import React from "react";
import { MinosGiay, TOTAL_FRAMES } from "./Minos";

const Root: React.FC = () => (
  <Composition id="MinosGiay" component={MinosGiay} durationInFrames={TOTAL_FRAMES} fps={30} width={1080} height={1920} />
);

registerRoot(Root);
