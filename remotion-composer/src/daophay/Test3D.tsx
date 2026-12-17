import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Env, Cam, Lights, FaceMill } from "./tools3d";

export const Test3D: React.FC = () => {
  const f = useCurrentFrame();
  const views: [number, number, number][] = [[2.6, 1.4, 2.6], [0.3, -3.2, 0.6], [3.4, -0.2, 0.8]];
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg,#f5ede9,#dee0e4)" }}>
      {views.map((v, i) => (
        <div key={i} style={{ position: "absolute", top: i * 640, left: 0 }}>
          <ThreeCanvas width={1080} height={640} camera={{ fov: 32 }}>
            <Env />
            <Lights />
            <Cam pos={v} look={[0, 0.45, 0]} />
            <FaceMill spin={f * 0.02} />
          </ThreeCanvas>
        </div>
      ))}
    </AbsoluteFill>
  );
};
