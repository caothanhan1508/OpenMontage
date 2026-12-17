import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { Env, Cam, Lights, FaceMill, EndMill, ThreadMill, SideCutter } from "./tools3d";

export const Test3D: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg,#f5ede9,#dee0e4)" }}>
      <ThreeCanvas width={1080} height={1920} camera={{ fov: 35 }}>
        <Env />
        <Lights />
        <Cam pos={[0, 2.5, 11]} look={[0, 0.5, 0]} />
        <group position={[-1.5, 3, 0]} rotation={[0.5, 0, 0]}><FaceMill spin={f * 0.03} /></group>
        <group position={[1.5, 2, 0]}><EndMill spin={f * 0.1} /></group>
        <group position={[-1.5, -2.5, 0]}><ThreadMill spin={f * 0.1} /></group>
        <group position={[1.5, -1.5, 0]} rotation={[0, 0.6, 0]}><SideCutter spin={f * 0.03} arbor={1} /></group>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
