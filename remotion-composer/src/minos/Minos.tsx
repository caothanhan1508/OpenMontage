import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  OffthreadVideo,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { FONT_DATA } from "./fontData";

// ---------- fonts (embedded, Vietnamese subsets) ----------
const FONT_FILES: [string, string, string, string][] = [];
for (const sub of ["latin", "latin-ext", "vietnamese"]) {
  FONT_FILES.push(["SpitSerif", `lora-${sub}-700-normal`, "700", "normal"]);
  FONT_FILES.push(["SpitSerif", `lora-${sub}-500-italic`, "500", "italic"]);
  FONT_FILES.push(["SpitSans", `montserrat-${sub}-600-normal`, "600", "normal"]);
  FONT_FILES.push(["SpitSans", `montserrat-${sub}-700-normal`, "700", "normal"]);
}
if (typeof document !== "undefined") {
  const handle = delayRender("fonts");
  Promise.all(
    FONT_FILES.map(([fam, file, weight, style]) => {
      const bin = Uint8Array.from(atob(FONT_DATA[file]), (c) => c.charCodeAt(0));
      const ff = new FontFace(fam, bin.buffer, { weight, style });
      document.fonts.add(ff);
      return ff.load();
    }),
  )
    .then(() => continueRender(handle))
    .catch((e) => {
      console.error(e);
      continueRender(handle);
    });
}
const SERIF = "SpitSerif, serif";
const SANS = "SpitSans, sans-serif";

const C = {
  bgTop: "#f5ede9",
  bgMid: "#ebe8e9",
  bgBot: "#dee0e4",
  kicker: "#d8262b",
  title: "#812327",
  sub: "#b0373c",
  pill: "#812327",
  red: "#d42027",
};

export const FPS = 30;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.22, 1, 0.36, 1);

// ---------- scene plan (seconds, aligned to pauses in the voiceover) ----------
type Clip = { src: string; dur: number };
type SceneDef = {
  start: number;
  kicker: string;
  title: string;
  sub?: string;
  pill?: string;
  titleSize?: number;
  clips: Clip[];
  end?: boolean;
};

const CUTS = [0, 7.0, 12.25, 17.15, 28.1, 37.6, 43.9, 49.8, 58.2];

const SCENES: SceneDef[] = [
  {
    start: CUTS[0],
    kicker: "KIỂM SOÁT CHẤT LƯỢNG",
    title: "Một đôi giày chịu lực thế nào mỗi ngày?",
    titleSize: 66,
    clips: [
      { src: "s1a", dur: 3.5 },
      { src: "s1b", dur: 3.5 },
    ],
  },
  {
    start: CUTS[1],
    kicker: "RỦI RO",
    title: "Bong đế, rách mũ",
    sub: "Lỗi khách hàng thấy ngay",
    clips: [
      { src: "s2a", dur: 2.6 },
      { src: "s2b", dur: 2.65 },
    ],
  },
  {
    start: CUTS[2],
    kicker: "TESTCOR MINOS",
    title: "Máy kéo vạn năng",
    sub: "Đo lực ngay tại phòng thí nghiệm nhà máy",
    clips: [
      { src: "s3a", dur: 2.5 },
      { src: "s3b", dur: 2.4 },
    ],
  },
  {
    start: CUTS[3],
    kicker: "01 · ĐẾ CAO SU",
    title: "Lực kéo đứt, độ giãn dài",
    pill: "Tiêu chuẩn ASTM D412",
    clips: [
      { src: "s4a", dur: 3.5 },
      { src: "s4b", dur: 3.7 },
      { src: "s4c", dur: 3.75 },
    ],
  },
  {
    start: CUTS[4],
    kicker: "02 · ĐỘ BÁM KEO ĐẾ",
    title: "Thử bóc tách",
    pill: "Ngàm Peel Grip · ghi lực bóc suốt mối dán",
    clips: [
      { src: "s5a", dur: 4.0 },
      { src: "s5b", dur: 5.5 },
    ],
  },
  {
    start: CUTS[5],
    kicker: "03 · DA & GIẢ DA",
    title: "Thử kéo với ngàm khí nén",
    titleSize: 68,
    clips: [
      { src: "s6a", dur: 3.0 },
      { src: "s6b", dur: 3.3 },
    ],
  },
  {
    start: CUTS[6],
    kicker: "PHẦN MỀM US-210",
    title: "Tự tính độ bền kéo, độ giãn dài",
    titleSize: 66,
    pill: "Xuất báo cáo cho từng lô vật liệu",
    clips: [
      { src: "s7a", dur: 3.0 },
      { src: "s7b", dur: 2.9 },
    ],
  },
  {
    start: CUTS[7],
    kicker: "SPIT × TESTCOR",
    title: "SPIT tư vấn máy và ngàm theo vật liệu của bạn",
    titleSize: 62,
    pill: "spit.com.vn",
    clips: [{ src: "s8a", dur: 8.3 }],
    end: true,
  },
];

export const TOTAL_FRAMES = Math.round(CUTS[CUTS.length - 1] * FPS);

// ---------- pieces ----------
const Header: React.FC<{ s: SceneDef; dur: number }> = ({ s, dur }) => {
  const f = useCurrentFrame();
  const out = interpolate(f, [dur - 8, dur], [1, 0], clamp);
  const item = (delay: number) => {
    const p = interpolate(f, [delay, delay + 14], [0, 1], { ...clamp, easing: ease });
    return { opacity: p * out, transform: `translateY(${(1 - p) * 26 + (1 - out) * -14}px)` };
  };
  return (
    <div style={{ position: "absolute", top: 290, left: 50, right: 50, height: 270, textAlign: "center", display: "flex", flexDirection: "column", justifyContent: "flex-start" }}>
      <div style={{ ...item(0), fontFamily: SANS, fontWeight: 700, fontSize: 32, letterSpacing: 2.5, color: C.kicker }}>{s.kicker}</div>
      <div style={{ ...item(3), fontFamily: SERIF, fontWeight: 700, fontSize: s.titleSize ?? 76, lineHeight: 1.12, color: C.title, marginTop: 8 }}>
        {s.title}
      </div>
      {s.sub && (
        <div style={{ ...item(7), fontFamily: SERIF, fontStyle: "italic", fontWeight: 500, fontSize: 38, color: C.sub, marginTop: 10 }}>{s.sub}</div>
      )}
    </div>
  );
};

const Pill: React.FC<{ text: string; dur: number; at?: number }> = ({ text, dur, at = 12 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const out = interpolate(f, [dur - 8, dur], [1, 0], clamp);
  const s = spring({ frame: f - at, fps, config: { damping: 14, stiffness: 160 } });
  return (
    <div style={{ position: "absolute", top: 1585, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          opacity: Math.min(1, s * 1.4) * out,
          transform: `scale(${0.85 + 0.15 * s})`,
          background: C.pill,
          color: "white",
          fontFamily: SANS,
          fontWeight: 600,
          fontSize: 34,
          padding: "16px 32px",
          borderRadius: 12,
          maxWidth: 940,
          textAlign: "center",
          lineHeight: 1.3,
          boxShadow: "0 8px 20px rgba(129,35,39,0.25)",
        }}
      >
        {text}
      </div>
    </div>
  );
};

// Video card: rounded footage window with a red top border, slow push-in per clip.
const VideoCard: React.FC<{ clips: Clip[]; dur: number }> = ({ clips, dur }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: f, fps, config: { damping: 18, stiffness: 120 } });
  const out = interpolate(f, [dur - 8, dur], [1, 0], clamp);
  let acc = 0;
  const seqs = clips.map((c, i) => {
    const from = Math.round(acc * fps);
    acc += c.dur;
    const len = i === clips.length - 1 ? dur - from : Math.round(acc * fps) - from;
    return { ...c, from, len };
  });
  return (
    <div
      style={{
        position: "absolute",
        top: 590,
        left: 70,
        width: 940,
        height: 940,
        borderRadius: 22,
        overflow: "hidden",
        borderTop: `8px solid ${C.red}`,
        boxShadow: "0 22px 50px rgba(40,40,60,0.22)",
        background: "#111",
        opacity: Math.min(1, enter * 1.3) * out,
        transform: `translateY(${(1 - enter) * 40}px) scale(${0.96 + 0.04 * enter})`,
      }}
    >
      {seqs.map((c, i) => (
        <Sequence key={i} from={c.from} durationInFrames={c.len} layout="none">
          <ClipView src={c.src} len={c.len} />
        </Sequence>
      ))}
    </div>
  );
};

const ClipView: React.FC<{ src: string; len: number }> = ({ src, len }) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [0, len], [1.0, 1.07], clamp);
  const flash = interpolate(f, [0, 5], [0.35, 0], clamp);
  return (
    <AbsoluteFill>
      <OffthreadVideo muted src={staticFile(`minos/${src}.mp4`)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${z})` }} />
      <AbsoluteFill style={{ background: "white", opacity: flash }} />
    </AbsoluteFill>
  );
};

const EndBrand: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [dur - 75, dur - 55], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ opacity: p, background: `linear-gradient(180deg, ${C.bgTop} 0%, ${C.bgMid} 45%, ${C.bgBot} 100%)`, alignItems: "center", justifyContent: "center" }}>
      <Img src={staticFile("minos/logo.png")} style={{ width: 260, transform: `scale(${0.9 + 0.1 * p})` }} />
      <div style={{ marginTop: 40, fontFamily: SANS, fontWeight: 700, fontSize: 40, letterSpacing: 3, color: C.kicker }}>SPIT × TESTCOR</div>
      <div style={{ marginTop: 14, fontFamily: SERIF, fontStyle: "italic", fontWeight: 500, fontSize: 40, color: C.title }}>
        Kiểm soát chất lượng vật liệu từ phòng thí nghiệm
      </div>
      <div style={{ marginTop: 34, fontFamily: SANS, fontWeight: 600, fontSize: 36, color: "white", background: C.pill, padding: "14px 34px", borderRadius: 12 }}>spit.com.vn</div>
    </AbsoluteFill>
  );
};

const SceneView: React.FC<{ s: SceneDef; dur: number }> = ({ s, dur }) => (
  <AbsoluteFill>
    <Header s={s} dur={s.end ? dur + 100 : dur} />
    <VideoCard clips={s.clips} dur={s.end ? dur + 100 : dur} />
    {s.pill && <Pill text={s.pill} dur={s.end ? dur + 100 : dur} />}
    {s.end && <EndBrand dur={dur} />}
  </AbsoluteFill>
);

export const MinosGiay: React.FC = () => {
  const f = useCurrentFrame();
  const prog = f / TOTAL_FRAMES;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.bgTop} 0%, ${C.bgMid} 45%, ${C.bgBot} 100%)` }}>
      <Img src={staticFile("minos/logo.png")} style={{ position: "absolute", top: 130, left: 540 - 61, width: 122 }} />
      {SCENES.map((s, i) => {
        const from = Math.round(CUTS[i] * FPS);
        const dur = Math.round(CUTS[i + 1] * FPS) - from;
        return (
          <Sequence key={i} from={from} durationInFrames={dur}>
            <SceneView s={s} dur={dur} />
          </Sequence>
        );
      })}
      <Audio src={staticFile("minos/voice.wav")} />
      <div style={{ position: "absolute", top: 0, left: 0, height: 8, width: `${prog * 100}%`, background: C.red, opacity: 0.85 }} />
    </AbsoluteFill>
  );
};
