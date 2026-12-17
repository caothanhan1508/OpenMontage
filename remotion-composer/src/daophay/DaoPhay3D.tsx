import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { C, SANS, SERIF, Header, Pill, Card, clamp, ease } from "./DaoPhay";
import { Env, Cam, Lights, FaceMill, EndMill, ThreadMill, SideCutter, Chips, M } from "./tools3d";

// Narration segment boundaries (seconds) in the user's voice-over (public/daophay/voice.wav),
// placed at the pauses between script paragraphs.
const BOUNDS = [0, 6.74, 13.55, 21.98, 29.54, 41.58, 45.76, 53.15, 61.67, 71.16, 78.12, 85.47, 89.72];
const seg = (i: number) => Math.round(BOUNDS[i + 1] * 30) - Math.round(BOUNDS[i] * 30);
// scene -> narration segments
const SCENE_SEGS = [[0], [1], [2], [3], [4], [5], [6], [7], [8, 9], [10], [11]];
export const SCENE_DUR = SCENE_SEGS.map((s, i) => s.reduce((a, k) => a + seg(k), 0) + (i === SCENE_SEGS.length - 1 ? 45 : 0));
export const TOTAL_3D = SCENE_DUR.reduce((a, b) => a + b, 0);

const W = 1080;
const H = 780;
const TOP = 470;

// ---------- shared ----------
const Stage3D: React.FC<{ dur: number; children: React.ReactNode; top?: number; height?: number; fov?: number }> = ({
  dur,
  children,
  top = TOP,
  height = H,
  fov = 32,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - 2, fps, config: { damping: 20, stiffness: 110 } });
  const out = interpolate(f, [dur - 10, dur], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 0,
        width: W,
        height,
        opacity: Math.min(1, s * 1.4) * (1 - out),
        transform: `scale(${0.92 + 0.08 * s + out * 0.06})`,
        WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 7%, black 82%, transparent 100%), linear-gradient(to right, transparent 0%, black 4%, black 96%, transparent 100%)",
        WebkitMaskComposite: "source-in",
        maskComposite: "intersect",
      }}
    >
      <ThreeCanvas width={W} height={height} camera={{ fov, near: 0.05, far: 100 }} gl={{ localClippingEnabled: true } as never}>
        <Env />
        <Lights />
        {children}
      </ThreeCanvas>
    </div>
  );
};

const Tag: React.FC<{ x: number; y: number; text: string; at: number; side?: "l" | "r"; len?: number }> = ({ x, y, text, at, side = "r", len = 90 }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [at, at + 12], [0, 1], { ...clamp, easing: ease });
  const dir = side === "r" ? 1 : -1;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, opacity: p }}>
      <div style={{ position: "absolute", left: x - 8, top: y - 8, width: 16, height: 16, borderRadius: 8, background: C.red, boxShadow: "0 0 0 5px rgba(212,32,39,0.25)" }} />
      <div
        style={{
          position: "absolute",
          top: y - 1.5,
          left: side === "r" ? x : x - len * p,
          width: len * p,
          height: 3,
          background: C.red,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: y - 26,
          left: side === "r" ? x + len + 8 : x - len - 8,
          background: "white",
          color: C.red,
          fontFamily: SANS,
          fontWeight: 700,
          fontSize: 30,
          padding: "6px 16px",
          borderRadius: 8,
          boxShadow: "0 6px 16px rgba(40,40,60,0.12)",
          whiteSpace: "nowrap",
          transform: `translateX(${side === "l" ? "-100%" : "0px"}) translateX(${(1 - p) * 20 * dir}px)`,
        }}
      >
        {text}
      </div>
    </div>
  );
};

const Box: React.FC<{ min: [number, number, number]; max: [number, number, number]; mat: THREE.Material }> = ({ min, max, mat }) => {
  const sx = max[0] - min[0];
  const sy = max[1] - min[1];
  const sz = max[2] - min[2];
  if (sx <= 0.001 || sy <= 0.001 || sz <= 0.001) return null;
  return (
    <mesh position={[(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2]} material={mat}>
      <boxGeometry args={[sx, sy, sz]} />
    </mesh>
  );
};

// ---------- rigs ----------

/** Face mill cutting the top of a block, camera tracks the tool. */
const FaceMillCut: React.FC<{ dur: number; close?: boolean }> = ({ dur, close }) => {
  const f = useCurrentFrame();
  const x = interpolate(f, [0, dur], close ? [-1.2, 1.2] : [-2.6, 2.4]);
  const stock = 0.14;
  const R = 1;
  const camX = close ? x : x * 0.5;
  return (
    <>
      <Cam pos={close ? [camX + 2.2, 1.0, 4.4] : [camX + 2.0, 1.9, 4.9]} look={[camX, close ? 0.35 : 0.3, 0]} />
      <Box min={[-4, -1.4, -1.6]} max={[4, 0, 1.6]} mat={M.work} />
      {/* machined strip */}
      <Box min={[-4, 0, -R]} max={[x, 0.004, R]} mat={M.workCut} />
      {/* remaining stock */}
      <Box min={[x + R * 0.75, 0, -1.6]} max={[4, stock, 1.6]} mat={M.stock} />
      <Box min={[-4, 0, R]} max={[x + R * 0.75, stock, 1.6]} mat={M.stock} />
      <Box min={[-4, 0, -1.6]} max={[x + R * 0.75, stock, -R]} mat={M.stock} />
      <group position={[x, 0.06, 0]}>
        <FaceMill spin={-f * 0.32} />
      </group>
      <Chips frame={f} origin={[x + 0.8, 0.1, 0.4]} dir={[1, 1, 0.6]} count={22} blue />
    </>
  );
};

const Lineup: React.FC<{ appearAt?: number[]; y?: number }> = ({ appearAt = [0, 0, 0, 0], y = 0 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = (i: number) => Math.max(0.0001, spring({ frame: f - appearAt[i], fps, config: { damping: 13, stiffness: 120 } }));
  return (
    <group position={[0, y, 0]}>
      <group position={[-2.8, 0.2, 0]} scale={0.66 * s(0)} rotation={[0.55, 0, 0]}>
        <FaceMill spin={f * 0.04} />
      </group>
      <group position={[-0.93, -1.55, 0]} scale={0.75 * s(1)}>
        <EndMill spin={f * 0.12} />
      </group>
      <group position={[0.97, 0, 0]} scale={0.7 * s(2)} rotation={[0, -0.55, 0]}>
        <SideCutter spin={-f * 0.03} arbor={0.9} />
      </group>
      <group position={[2.8, -1.55, 0]} scale={0.75 * s(3)}>
        <ThreadMill spin={f * 0.12} />
      </group>
    </group>
  );
};

const LineupLabels: React.FC<{ appearAt: number[]; top: number }> = ({ appearAt, top }) => {
  const f = useCurrentFrame();
  const names = ["Dao phay mặt", "Dao phay ngón", "Dao phay ba mặt", "Dao phay ren"];
  const xs = [123, 401, 679, 957];
  return (
    <>
      {names.map((n, i) => {
        const p = interpolate(f, [appearAt[i] + 6, appearAt[i] + 18], [0, 1], { ...clamp, easing: ease });
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              top,
              left: xs[i] - 135,
              width: 270,
              textAlign: "center",
              opacity: p,
              transform: `translateY(${(1 - p) * 16}px)`,
            }}
          >
            <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 26, color: C.kicker }}>{i + 1}</div>
            <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 28, color: C.value, lineHeight: 1.15 }}>{n}</div>
          </div>
        );
      })}
    </>
  );
};

// ---------- scenes ----------
type SP = { dur: number };

const S1: React.FC<SP> = ({ dur }) => (
  <>
    <Header kicker="GIẢI MÃ · GIA CÔNG CNC" title="PHAY LÀ GÌ?" sub="dao nhiều lưỡi quay, bóc vật liệu khỏi phôi" dur={dur} />
    <Stage3D dur={dur}>
      <FaceMillCut dur={dur} />
    </Stage3D>
    <Pill text="nhiều lưỡi cắt quay liên tục để bóc tách vật liệu" at={30} dur={dur} />
    <Card rows={[["DỤNG CỤ", "dao có nhiều lưỡi cắt"], ["CHUYỂN ĐỘNG", "dao quay liên tục, bóc vật liệu"]]} at={46} dur={dur} gap={36} />
  </>
);

const S2: React.FC<SP> = ({ dur }) => {
  const at = [44, 66, 88, 110];
  return (
    <>
      <Header kicker="PHÂN LOẠI" title="4 LOẠI DAO PHAY PHỔ BIẾN" sub="chọn theo bề mặt và yêu cầu gia công" dur={dur} titleSize={64} />
      <Stage3D dur={dur} fov={30}>
        <Cam pos={[0, 1.0, 9.5]} look={[0, 0.1, 0]} />
        <Lineup appearAt={at} />
      </Stage3D>
      <LineupLabels appearAt={at} top={TOP + 640} />
      <Pill text="mỗi bề mặt cần một loại dao phù hợp" at={20} dur={dur} top={1420} />
    </>
  );
};

const S3a: React.FC<SP> = ({ dur }) => {
  const f = useCurrentFrame();
  const ang = interpolate(f, [0, dur], [0.4, 1.3]);
  return (
    <>
      <Header kicker="LOẠI 1 · FACE MILLING CUTTER" title="DAO PHAY MẶT" sub="chuyên gia công mặt phẳng lớn" dur={dur} exit={false} />
      <Stage3D dur={dur}>
        <Cam pos={[Math.cos(ang) * 4.6, -1.3, Math.sin(ang) * 4.6]} look={[0, 0.35, 0]} />
        <group position={[0, 0, 0]}>
          <FaceMill
            spin={interpolate(f, [60, dur], [0, 2.2], { ...clamp, easing: Easing.in(Easing.quad) })}
            insertT={(i) => interpolate(f, [10 + i * 7, 26 + i * 7], [0, 1], { ...clamp, easing: ease })}
          />
        </group>
      </Stage3D>
      <Pill text="gia công bề mặt phẳng, diện tích lớn" at={60} dur={dur + 999} />
    </>
  );
};

const S3b: React.FC<SP> = ({ dur }) => (
  <>
    <Header kicker="LOẠI 1 · FACE MILLING CUTTER" title="DAO PHAY MẶT" sub="chuyên gia công mặt phẳng lớn" dur={dur} enter={false} />
    <Stage3D dur={dur}>
      <FaceMillCut dur={dur} close />
    </Stage3D>
    <Tag x={300} y={TOP + 360} text="lưỡi chính" at={14} side="l" len={40} />
    <Tag x={640} y={TOP + 450} text="lưỡi phụ · mặt đầu" at={50} side="r" len={50} />
    <Pill text="nhiều lưỡi cùng cắt: năng suất cao, mặt nhẵn" at={90} dur={dur} />
    <Card
      rows={[
        ["LƯỠI CẮT CHÍNH", "ở mặt trụ"],
        ["LƯỠI CẮT PHỤ", "ở mặt đầu"],
        ["ƯU ĐIỂM", "tăng năng suất, bề mặt nhẵn hơn"],
      ]}
      at={30}
      dur={dur}
      gap={40}
      top={1365}
    />
  </>
);

const S4a: React.FC<SP> = ({ dur }) => {
  const f = useCurrentFrame();
  const camY = interpolate(f, [0, dur], [2.6, 1.6]);
  return (
    <>
      <Header kicker="LOẠI 2 · END MILL" title="DAO PHAY NGÓN" sub="rất phổ biến trong gia công CNC" dur={dur} exit={false} />
      <Stage3D dur={dur} fov={30}>
        <Cam pos={[0.4, camY + 0.4, 9.6]} look={[0, 2.1, 0]} />
        <group position={[0, 0.2, 0]} rotation={[0.15, 0, -0.22]}>
          <EndMill spin={f * 0.06} R={0.55} flute={2.1} shank={2.2} />
        </group>
      </Stage3D>
      <Tag x={575} y={TOP + 330} text="lưỡi xoắn trên thân" at={130} side="r" len={110} />
      <Tag x={470} y={TOP + 585} text="lưỡi ở mặt đầu" at={150} side="l" len={90} />
      <Pill text="lưỡi xoắn: thoát phoi tốt, cắt ổn định" at={190} dur={dur + 999} />
      <Card
        rows={[
          ["VỊ TRÍ LƯỠI CẮT", "trên thân và mặt đầu dao"],
          ["DẠNG LƯỠI", "thường là lưỡi xoắn"],
          ["LỢI ÍCH", "thoát phoi tốt, cắt ổn định"],
        ]}
        at={140}
        dur={dur}
        gap={40}
      />
    </>
  );
};

const S4b: React.FC<SP> = ({ dur }) => {
  const f = useCurrentFrame();
  const R = 0.45;
  const x = interpolate(f, [0, dur], [-1.6, 1.2]);
  const d = 0.6;
  return (
    <>
      <Header kicker="LOẠI 2 · END MILL" title="DAO PHAY NGÓN" sub="rất phổ biến trong gia công CNC" dur={dur} enter={false} />
      <Stage3D dur={dur}>
        <Cam pos={[x * 0.4 - 4.6, 5.6, 4.6]} look={[x * 0.4 + 0.3, 0.6, 0]} />
        <Box min={[-3.5, -1.3, -1.6]} max={[3.5, 0, 1.6]} mat={M.work} />
        <Box min={[-3.5, 0, R]} max={[3.5, d, 1.6]} mat={M.work} />
        <Box min={[-3.5, 0, -1.6]} max={[3.5, d, -R]} mat={M.work} />
        <Box min={[-3.5, 0, -R]} max={[x, 0.004, R]} mat={M.workCut} />
        <Box min={[x, 0, -R]} max={[3.5, d, R]} mat={M.stock} />
        <group position={[x, 0.01, 0]}>
          <EndMill spin={-f * 0.5} R={R} flute={1.4} shank={1.8} />
        </group>
        <Chips frame={f} origin={[x + 0.3, d + 0.05, 0]} dir={[0.6, 1, 0.2]} count={16} blue />
      </Stage3D>
      <Pill text="gia công rãnh, mặt bậc, biên dạng phức tạp" at={8} dur={dur} />
    </>
  );
};

const S5a: React.FC<SP> = ({ dur }) => {
  const f = useCurrentFrame();
  const ang = interpolate(f, [0, dur], [0.15, 1.15], { easing: Easing.inOut(Easing.quad) });
  return (
    <>
      <Header kicker="LOẠI 3 · SIDE & FACE MILLING CUTTER" title="DAO PHAY BA MẶT" sub="lưỡi cắt ở mặt trụ và hai mặt bên" dur={dur} exit={false} />
      <Stage3D dur={dur}>
        <Cam pos={[Math.sin(ang) * 7.0, 1.0, Math.cos(ang) * 7.0]} look={[0, 0, 0]} />
        <SideCutter spin={-f * 0.03} arbor={0.9} />
      </Stage3D>
      <Pill text="3 mặt cắt: mặt trụ + hai mặt bên" at={70} dur={dur + 999} />
    </>
  );
};

const S5b: React.FC<SP> = ({ dur }) => {
  const f = useCurrentFrame();
  const R = 1.4;
  const T = 0.32;
  const depth = 0.55;
  const x = interpolate(f, [0, dur], [-1.8, 1.4]);
  return (
    <>
      <Header kicker="LOẠI 3 · SIDE & FACE MILLING CUTTER" title="DAO PHAY BA MẶT" sub="lưỡi cắt ở mặt trụ và hai mặt bên" dur={dur} enter={false} />
      <Stage3D dur={dur}>
        <Cam pos={[x * 0.4 + 4.0, 3.0, 7.0]} look={[x * 0.4, 0.4, 0]} />
        <Box min={[-3.8, -1.3, -1.5]} max={[3.8, -depth, 1.5]} mat={M.work} />
        <Box min={[-3.8, -depth, T / 2]} max={[3.8, 0, 1.5]} mat={M.work} />
        <Box min={[-3.8, -depth, -1.5]} max={[3.8, 0, -T / 2]} mat={M.work} />
        <Box min={[x + 0.55, -depth, -T / 2]} max={[3.8, 0, T / 2]} mat={M.stock} />
        <group position={[x, R - depth, 0]}>
          <SideCutter R={R} T={T} spin={-f * 0.12} arbor={4.2} />
        </group>
        <Chips frame={f} origin={[x + 0.9, 0.05, 0]} dir={[0.8, 1, 0]} count={18} />
      </Stage3D>
      <Pill text="lắp trên máy phay ngang" at={10} dur={dur} />
      <Card
        rows={[
          ["ỨNG DỤNG", "rãnh, rãnh xuyên, mặt bậc"],
          ["MÁY", "máy phay ngang"],
          ["LỢI ÍCH", "hiệu quả cao, bề mặt đẹp"],
        ]}
        at={24}
        dur={dur}
        gap={50}
      />
    </>
  );
};

const ThreadRig: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const rh = 0.9;
  const Hh = 2.6;
  const pitch = 0.17;
  const block = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-2, 0);
    s.lineTo(-rh, 0);
    s.absarc(0, 0, rh, Math.PI, 0, true);
    s.lineTo(2, 0);
    s.lineTo(2, 2);
    s.lineTo(-2, 2);
    s.lineTo(-2, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: Hh, bevelEnabled: false, curveSegments: 64 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -Hh, 0);
    return g;
  }, []);
  const clip = useMemo(() => [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.02)], []);
  const turns = (Hh - 0.3) / pitch;
  const helix = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const N = Math.round(turns * 48);
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const a = t * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * (rh - 0.005), -0.15 - t * (Hh - 0.3), Math.sin(a) * (rh - 0.005)));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N, 0.035, 6, false);
  }, []);
  const redClip = useMemo(() => {
    const m = M.red.clone();
    m.clippingPlanes = clip;
    return m;
  }, [clip]);
  const p = interpolate(f, [20, dur - 70], [0, 1], clamp);
  const segs = Math.floor(Math.round(turns * 48) * p);
  helix.setDrawRange(0, segs * 6 * 6);
  const a = p * turns * Math.PI * 2;
  const orbit = rh - 0.43;
  const retract = interpolate(f, [dur - 60, dur - 20], [0, 1], { ...clamp, easing: ease });
  const tipY = -0.15 - p * (Hh - 0.3) - 0.35 + 0.0;
  const tx = Math.cos(a) * orbit * (1 - retract);
  const tz = Math.sin(a) * orbit * (1 - retract);
  const ty = interpolate(retract, [0, 1], [tipY - 0.1 + 0.0, 0.6]);
  return (
    <>
      <Cam pos={[0.3, 1.1, 5.2]} look={[0, -1.25, -0.4]} />
      <mesh geometry={block} material={M.work} />
      <mesh geometry={helix} material={redClip} />
      <group position={[tx, Math.max(ty, -Hh + 0.05), tz]}>
        <ThreadMill spin={-f * 0.45} R={0.42} flute={1.0} shank={2.6} pitch={pitch} />
      </group>
    </>
  );
};

const S6: React.FC<SP> = ({ dur }) => {
  const second = seg(8);
  return (
    <>
      <Header kicker="LOẠI 4 · THREAD MILLING CUTTER" title="DAO PHAY REN" sub="nội suy xoắn ốc thay cho taro" dur={dur} />
      <Stage3D dur={dur}>
        <ThreadRig dur={dur} />
      </Stage3D>
      <Pill text="chuyển động nội suy xoắn ốc trên máy CNC" at={40} dur={dur} />
      <Card
        rows={[
          ["KÍCH THƯỚC REN", "kiểm soát tốt"],
          ["LINH HOẠT", "dùng cho nhiều đường kính"],
          ["AN TOÀN", "giảm rủi ro gãy dao"],
        ]}
        at={second}
        dur={dur}
        gap={50}
      />
    </>
  );
};

const S7: React.FC<SP> = ({ dur }) => {
  const at = [6, 12, 18, 24];
  return (
    <>
      <Header kicker="KẾT LUẬN" title="CHỌN ĐÚNG DAO" sub="mỗi loại dao có cấu tạo và ứng dụng riêng" dur={dur} />
      <Stage3D dur={dur} fov={30} height={600}>
        <Cam pos={[0, 1.0, 9.5]} look={[0, 0.1, 0]} />
        <Lineup appearAt={at} />
      </Stage3D>
      <Card
        rows={[
          ["TỐI ƯU", "năng suất gia công"],
          ["NÂNG CAO", "chất lượng bề mặt"],
          ["GIẢM", "chi phí sản xuất"],
        ]}
        at={50}
        dur={dur}
        gap={30}
        top={1130}
      />
    </>
  );
};

const S8: React.FC<SP> = ({ dur }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - 4, fps, config: { damping: 12, stiffness: 120 } });
  return (
    <>
      <Header kicker="THEO DÕI" title="SPIT" sub="dao cụ & công nghệ gia công CNC" dur={dur + 999} titleSize={96} />
      <Stage3D dur={dur + 999} fov={30} height={600}>
        <Cam pos={[0, 1.0, 9.5]} look={[0, 0.1, 0]} />
        <Lineup />
      </Stage3D>
      <div style={{ position: "absolute", top: 1150, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div
          style={{
            transform: `scale(${0.7 + 0.3 * s})`,
            opacity: Math.min(1, s * 1.5),
            background: C.pill,
            color: "white",
            fontFamily: SANS,
            fontWeight: 700,
            fontSize: 44,
            padding: "22px 46px",
            borderRadius: 16,
            boxShadow: "0 12px 30px rgba(129,35,39,0.3)",
          }}
        >
          Theo dõi SPIT để xem thêm
        </div>
      </div>
    </>
  );
};

const SCENES: React.FC<SP>[] = [S1, S2, S3a, S3b, S4a, S4b, S5a, S5b, S6, S7, S8];

export const DaoPhay3D: React.FC = () => {
  const f = useCurrentFrame();
  let acc = 0;
  const starts = SCENE_DUR.map((d) => {
    const s = acc;
    acc += d;
    return s;
  });
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.bgTop} 0%, ${C.bgMid} 45%, ${C.bgBot} 100%)` }}>
      <Img src={staticFile("daophay/logo.png")} style={{ position: "absolute", top: 130, left: 540 - 61, width: 122 }} />
      {SCENES.map((Scene, i) => (
        <Sequence key={i} from={starts[i]} durationInFrames={SCENE_DUR[i]}>
          <Scene dur={SCENE_DUR[i]} />
        </Sequence>
      ))}
      <Audio src={staticFile("daophay/voice.wav")} />
      <div style={{ position: "absolute", top: 0, left: 0, height: 8, width: `${(f / TOTAL_3D) * 100}%`, background: C.red, opacity: 0.85 }} />
    </AbsoluteFill>
  );
};
