import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { continueRender, delayRender } from "remotion";
import { FONT_DATA } from "./fontData";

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
  ).then(() => continueRender(handle)).catch((e) => { console.error(e); continueRender(handle); });
}
export const SERIF = "SpitSerif, serif";
export const SANS = "SpitSans, sans-serif";

// Palette sampled from the reference video
export const C = {
  bgTop: "#f5ede9",
  bgMid: "#ebe8e9",
  bgBot: "#dee0e4",
  kicker: "#d8262b",
  title: "#812327",
  sub: "#b0373c",
  pill: "#812327",
  cardTop: "#d42027",
  label: "#8b8b92",
  value: "#262629",
  green: "#17a04a",
  red: "#d42027",
};

export const FPS = 30;
export const AUDIO_DELAY = 6;
export const AUDIO = [4.45, 4.14, 3.96, 7.43, 8.5, 6.89, 8.74, 9.37];
export const DUR = AUDIO.map((d, i) => Math.round((d + 0.75) * FPS) + AUDIO_DELAY + (i === AUDIO.length - 1 ? 45 : 0));
export const TOTAL_FRAMES = DUR.reduce((a, b) => a + b, 0);

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ease = Easing.bezier(0.22, 1, 0.36, 1);

// ---------- shared pieces ----------

const useSceneFade = (dur: number) => {
  const f = useCurrentFrame();
  const out = interpolate(f, [dur - 9, dur], [1, 0], clamp);
  return { f, out };
};

export const Header: React.FC<{ kicker: string; title: string; sub: string; dur: number; titleSize?: number; enter?: boolean; exit?: boolean }> = ({
  kicker,
  title,
  sub,
  dur,
  titleSize = 74,
  enter = true,
  exit = true,
}) => {
  const sf = useSceneFade(dur);
  const f = sf.f;
  const out = exit ? sf.out : 1;
  const item = (delay: number) => {
    const p = enter ? interpolate(f, [delay, delay + 14], [0, 1], { ...clamp, easing: ease }) : 1;
    return {
      opacity: p * out,
      transform: `translateY(${(1 - p) * 26 + (1 - out) * -14}px)`,
    };
  };
  return (
    <div style={{ position: "absolute", top: 278, left: 40, right: 40, textAlign: "center" }}>
      <div style={{ ...item(0), fontFamily: SANS, fontWeight: 700, fontSize: 34, letterSpacing: 2.5, color: C.kicker }}>
        {kicker}
      </div>
      <div
        style={{
          ...item(3),
          fontFamily: SERIF,
          fontWeight: 700,
          fontSize: titleSize,
          lineHeight: 1.12,
          color: C.title,
          marginTop: 6,
        }}
      >
        {title}
      </div>
      <div style={{ ...item(7), fontFamily: SERIF, fontStyle: "italic", fontSize: 38, color: C.sub, marginTop: 8 }}>
        {sub}
      </div>
    </div>
  );
};

export const Pill: React.FC<{ text: string; at: number; dur: number; top?: number }> = ({ text, at, dur, top = 1255 }) => {
  const { f, out } = useSceneFade(dur);
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - at, fps, config: { damping: 14, stiffness: 160 } });
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          opacity: Math.min(1, s * 1.4) * out,
          transform: `scale(${0.85 + 0.15 * s})`,
          background: C.pill,
          color: "white",
          fontFamily: SANS,
          fontWeight: 600,
          fontSize: 33,
          padding: "16px 30px",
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

export const Card: React.FC<{ rows: [string, string][]; at: number; dur: number; top?: number; gap?: number }> = ({
  rows,
  at,
  dur,
  top = 1365,
  gap = 22,
}) => {
  const { f, out } = useSceneFade(dur);
  const box = interpolate(f, [at, at + 14], [0, 1], { ...clamp, easing: ease });
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 90,
        right: 90,
        background: "white",
        borderRadius: 14,
        borderTop: `7px solid ${C.cardTop}`,
        boxShadow: "0 14px 34px rgba(40,40,60,0.10)",
        padding: "14px 38px 18px",
        opacity: box * out,
        transform: `translateY(${(1 - box) * 30}px)`,
      }}
    >
      {rows.map(([label, value], i) => {
        const p = interpolate(f, [at + 8 + i * gap, at + 22 + i * gap], [0, 1], { ...clamp, easing: ease });
        return (
          <div
            key={i}
            style={{
              padding: "14px 0 12px",
              borderTop: i === 0 ? "none" : "2px solid #ececef",
              opacity: p,
              transform: `translateX(${(1 - p) * -24}px)`,
            }}
          >
            <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 23, letterSpacing: 1.6, color: C.label }}>
              {label}
            </div>
            <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 36, color: C.value, marginTop: 4 }}>{value}</div>
          </div>
        );
      })}
    </div>
  );
};

// Stage for the illustration: enters with a soft scale/blur, leaves with a slide.
export const Stage: React.FC<{ dur: number; children: React.ReactNode; top?: number; height?: number }> = ({
  dur,
  children,
  top = 500,
  height = 720,
}) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - 4, fps, config: { damping: 18, stiffness: 120 } });
  const out = interpolate(f, [dur - 10, dur], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 0,
        width: 1080,
        height,
        opacity: Math.min(1, s * 1.3) * (1 - out),
        transform: `translateX(${out * -120}px) scale(${0.9 + 0.1 * s})`,
        filter: `blur(${(1 - Math.min(1, s)) * 8 + out * 6}px)`,
      }}
    >
      {children}
    </div>
  );
};

export const Defs: React.FC = () => (
  <defs>
    <linearGradient id="metal" x1="0" x2="1">
      <stop offset="0" stopColor="#5f6368" />
      <stop offset="0.38" stopColor="#dfe2e6" />
      <stop offset="0.6" stopColor="#a4a8ad" />
      <stop offset="1" stopColor="#585c61" />
    </linearGradient>
    <linearGradient id="body" x1="0" x2="1">
      <stop offset="0" stopColor="#111113" />
      <stop offset="0.4" stopColor="#3b3b40" />
      <stop offset="1" stopColor="#121214" />
    </linearGradient>
    <linearGradient id="block" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#d6d8dc" />
      <stop offset="1" stopColor="#b4b7bd" />
    </linearGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#f2f4f7" />
      <stop offset="0.5" stopColor="#ffffff" />
      <stop offset="1" stopColor="#e3e6ea" />
    </linearGradient>
    <radialGradient id="disc" cx="0.45" cy="0.4" r="0.7">
      <stop offset="0" stopColor="#4a4a50" />
      <stop offset="1" stopColor="#141416" />
    </radialGradient>
    <linearGradient id="insert" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#f4f5f7" />
      <stop offset="1" stopColor="#9fa3a9" />
    </linearGradient>
    <marker id="arrowR" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto">
      <path d="M0,0 L10,5 L0,10 z" fill={C.red} />
    </marker>
  </defs>
);

export const Label: React.FC<{ x: number; y: number; text: string; o?: number; anchor?: "start" | "middle" | "end"; size?: number; color?: string; italic?: boolean }> = ({
  x,
  y,
  text,
  o = 1,
  anchor = "start",
  size = 30,
  color = C.red,
  italic,
}) => (
  <text
    x={x}
    y={y}
    opacity={o}
    textAnchor={anchor}
    fontFamily={italic ? SERIF : SANS}
    fontStyle={italic ? "italic" : "normal"}
    fontWeight={italic ? 500 : 600}
    fontSize={size}
    fill={color}
  >
    {text}
  </text>
);

export const appear = (f: number, at: number, len = 12) => interpolate(f, [at, at + len], [0, 1], { ...clamp, easing: ease });

// Face-mill side view centred at x, body bottom at y
const FaceMill: React.FC<{ x: number; y: number; w?: number; f: number }> = ({ x, y, w = 230, f }) => {
  const h = 95;
  const flick = (f % 6) / 6;
  return (
    <g>
      <rect x={x - 38} y={y - h - 210} width={76} height={170} fill="url(#metal)" rx={4} />
      <path d={`M${x - 38},${y - h - 42} L${x + 38},${y - h - 42} L${x + 70},${y - h} L${x - 70},${y - h} z`} fill="url(#metal)" />
      <path d={`M${x - w / 2},${y - h} L${x + w / 2},${y - h} L${x + w / 2 - 10},${y} L${x - w / 2 + 10},${y} z`} fill="url(#body)" />
      {[0, 1, 2, 3].map((i) => {
        const px = x - w / 2 + 18 + ((i * (w - 36)) / 3 + flick * ((w - 36) / 3)) % (w - 36);
        return <rect key={i} x={px - 14} y={y - 30} width={28} height={30} fill="url(#insert)" opacity={0.85} rx={3} />;
      })}
    </g>
  );
};

// ---------- scenes ----------

const S1: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const cx = 660;
  const cy = 360;
  const R = 200;
  const N = 8;
  const rot = interpolate(f, [70, dur], [0, 300], clamp);
  const tip = { x: 250, y: 360 };
  return (
    <>
      <Header kicker="GIẢI MÃ · DAO PHAY" title="DAO PHAY LÀ GÌ?" sub="nhiều dao tiện trên một vòng quay" dur={dur} />
      <Stage dur={dur}>
        <svg width={1080} height={720} viewBox="0 0 1080 720">
          <Defs />
          {/* turning tool */}
          <g opacity={appear(f, 6)}>
            <rect x={50} y={340} width={170} height={42} fill="url(#metal)" rx={4} />
            <path d={`M220,340 L${tip.x + 18},${tip.y - 6} L220,382 z`} fill="url(#insert)" stroke="#7b7f85" strokeWidth={2} />
            <Label x={140} y={440} text="1 dao tiện" anchor="middle" color={C.value} />
          </g>
          {/* cutter disc */}
          <g transform={`rotate(${rot} ${cx} ${cy})`} opacity={appear(f, 10)}>
            <circle cx={cx} cy={cy} r={R} fill="url(#disc)" />
            <circle cx={cx} cy={cy} r={62} fill="url(#metal)" />
            <circle cx={cx} cy={cy} r={22} fill="#2a2a2e" />
            {Array.from({ length: N }).map((_, i) => {
              const a = (i / N) * Math.PI * 2 - Math.PI / 2;
              const tx = cx + Math.cos(a) * (R - 30);
              const ty = cy + Math.sin(a) * (R - 30);
              const start = 18 + i * 5;
              const p = interpolate(f, [start, start + 16], [0, 1], { ...clamp, easing: ease });
              // fly from the turning-tool tip (counter-rotated: rotation is 0 before frame 70)
              const x = interpolate(p, [0, 1], [tip.x, tx]);
              const y = interpolate(p, [0, 1], [tip.y, ty]) - Math.sin(p * Math.PI) * 60;
              return (
                <g key={i} opacity={p} transform={`rotate(${(a * 180) / Math.PI + 45} ${x} ${y})`}>
                  <rect x={x - 26} y={y - 26} width={52} height={52} rx={6} fill="url(#insert)" stroke="#8d9197" strokeWidth={2} />
                  <circle cx={x} cy={y} r={7} fill="#55585d" />
                </g>
              );
            })}
          </g>
          <g opacity={appear(f, 64)}>
            <path d="M738.7,143.9 A230 230 0 0 1 868.4,262.8" stroke={C.red} strokeWidth={5} fill="none" markerEnd="url(#arrowR)" />
            <Label x={cx} y={cy + R + 70} text="= 8 dao tiện cùng quay" anchor="middle" size={34} />
          </g>
        </svg>
      </Stage>
      <Pill text="mỗi răng dao phay ≈ một con dao tiện" at={28} dur={dur} />
      <Card rows={[["CẤU TẠO", "dao cắt quay, nhiều răng"], ["MỖI RĂNG", "tương đương một dao tiện"]]} at={40} dur={dur} />
    </>
  );
};

const S2: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const tx = interpolate(f, [8, dur - 6], [170, 790], clamp);
  const top = 430;
  const stock = 46;
  const w = 230;
  const chips = Array.from({ length: 26 }).map((_, i) => {
    const born = 10 + i * 4.2;
    const age = f - born;
    if (age < 0 || age > 22) return null;
    const bx = interpolate(born, [8, dur - 6], [170, 790], clamp) + w / 2 - 6;
    const r1 = ((i * 37) % 11) / 11;
    const r2 = ((i * 53) % 7) / 7;
    const x = bx + age * (5 + r1 * 6);
    const y = top - 10 - age * (9 + r2 * 5) + age * age * 0.55;
    return (
      <path
        key={i}
        d={`M${x},${y} q 8,-10 16,0 q -4,9 -12,4`}
        stroke={i % 3 ? "#8a6a3a" : "#5d6066"}
        strokeWidth={4}
        fill="none"
        opacity={interpolate(age, [0, 4, 22], [0, 1, 0])}
        transform={`rotate(${age * 25} ${x} ${y})`}
      />
    );
  });
  return (
    <>
      <Header kicker="NGUYÊN LÝ" title="VÌ SAO NĂNG SUẤT CAO?" sub="nhiều lưỡi cùng cắt, không chạy không" dur={dur} titleSize={68} />
      <Stage dur={dur}>
        <svg width={1080} height={720} viewBox="0 0 1080 720">
          <Defs />
          <rect x={60} y={top} width={960} height={200} fill="url(#block)" />
          {/* stock to remove, only ahead of the tool */}
          <rect x={tx + w / 2 - 10} y={top - stock} width={Math.max(0, 1020 - (tx + w / 2 - 10))} height={stock} fill="#c9ccd1" />
          {/* freshly machined strip */}
          <rect x={60} y={top} width={Math.max(0, tx - w / 2 - 50)} height={8} fill="url(#shine)" />
          {[0, 1, 2, 3].map((i) => (
            <line key={i} x1={tx - w / 2 - 180 + i * 10} x2={tx - w / 2 - 40} y1={top - 140 + i * 30} y2={top - 140 + i * 30} stroke="#c3c5ca" strokeWidth={4} />
          ))}
          <FaceMill x={tx} y={top + 0} w={w} f={f} />
          {chips}
          <g opacity={appear(f, 30)}>
            <line x1={540} y1={150} x2={tx + 40} y2={top - 70} stroke={C.red} strokeWidth={3} markerEnd="url(#arrowR)" opacity={0} />
          </g>
          <g opacity={appear(f, 22)}>
            <Label x={540} y={top + 280} text="lưỡi cắt dài · cắt liên tục" anchor="middle" size={32} color={C.value} italic />
          </g>
        </svg>
      </Stage>
      <Pill text="nhiều lưỡi cắt cùng lúc = năng suất cao" at={22} dur={dur} />
      <Card rows={[["LƯỠI CẮT", "nhiều lưỡi tham gia cùng lúc"], ["HÀNH TRÌNH CHẠY KHÔNG", "gần như không có"]]} at={34} dur={dur} />
    </>
  );
};

const GroupIcon: React.FC<{ kind: 0 | 1 | 2 }> = ({ kind }) => (
  <svg width={220} height={150} viewBox="0 0 220 150">
    <Defs />
    {kind === 0 && (
      <>
        <rect x={20} y={70} width={180} height={60} fill="url(#block)" />
        <rect x={20} y={64} width={180} height={8} fill={C.red} />
      </>
    )}
    {kind === 1 && (
      <>
        <path d="M20,60 L85,60 L85,100 L135,100 L135,60 L200,60 L200,130 L20,130 z" fill="url(#block)" />
        <path d="M85,60 L85,100 L135,100 L135,60" stroke={C.red} strokeWidth={7} fill="none" />
      </>
    )}
    {kind === 2 && (
      <>
        <path d="M20,130 L20,80 Q60,30 110,75 Q160,120 200,60 L200,130 z" fill="url(#block)" />
        <path d="M20,80 Q60,30 110,75 Q160,120 200,60" stroke={C.red} strokeWidth={7} fill="none" />
      </>
    )}
  </svg>
);

const S3: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items: [string, string][] = [
    ["Mặt phẳng", "phay mặt"],
    ["Rãnh", "phay rãnh"],
    ["Định hình", "biên dạng"],
  ];
  // match VO: each group named roughly 1s apart
  const ats = [30, 52, 74];
  return (
    <>
      <Header kicker="PHÂN LOẠI" title="3 NHÓM DAO PHAY" sub="chia theo công dụng gia công" dur={dur} />
      <Stage dur={dur}>
        <div style={{ position: "absolute", top: 150, left: 60, right: 60, display: "flex", gap: 24, justifyContent: "center" }}>
          {items.map(([t, s], i) => {
            const sp = spring({ frame: f - ats[i], fps, config: { damping: 13, stiffness: 150 } });
            return (
              <div
                key={i}
                style={{
                  width: 300,
                  background: "white",
                  borderRadius: 14,
                  borderTop: `7px solid ${C.cardTop}`,
                  boxShadow: "0 14px 34px rgba(40,40,60,0.10)",
                  padding: "26px 10px 30px",
                  textAlign: "center",
                  opacity: Math.min(1, sp * 1.5),
                  transform: `translateY(${(1 - sp) * 80}px) scale(${0.8 + 0.2 * sp})`,
                }}
              >
                <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 30, color: C.kicker }}>{i + 1}</div>
                <GroupIcon kind={i as 0 | 1 | 2} />
                <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 38, color: C.value }}>{t}</div>
                <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 28, color: C.label, marginTop: 4 }}>{s}</div>
              </div>
            );
          })}
        </div>
      </Stage>
      <Pill text="dao thông dụng đều đã được tiêu chuẩn hoá" at={84} dur={dur} top={1060} />
    </>
  );
};

const S4: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const top = 470;
  const w = 300;
  const tx = interpolate(f, [10, dur - 8], [330, 760], clamp);
  return (
    <>
      <Header kicker="LOẠI 1" title="DAO PHAY MẶT ĐẦU" sub="chuyên trị mặt phẳng lớn" dur={dur} />
      <Stage dur={dur}>
        <svg width={1080} height={720} viewBox="0 0 1080 720">
          <Defs />
          <rect x={60} y={top} width={960} height={180} fill="url(#block)" />
          <rect x={tx + w / 2 - 10} y={top - 34} width={Math.max(0, 1020 - (tx + w / 2 - 10))} height={34} fill="#c9ccd1" />
          <rect x={60} y={top} width={Math.max(0, tx - w / 2 + 10 - 60)} height={10} fill="url(#shine)" />
          <FaceMill x={tx} y={top} w={w} f={f} />
          {/* axis */}
          <g opacity={appear(f, 30)}>
            <line x1={tx} y1={50} x2={tx} y2={top + 60} stroke={C.red} strokeWidth={3} strokeDasharray="12 9" />
            <path d={`M${tx + 30},${top} L${tx + 30},${top + 30} L${tx},${top + 30}`} stroke={C.red} strokeWidth={3} fill="none" opacity={0} />
            <Label x={tx - 16} y={80} text="trục dao ⊥ mặt gia công" size={30} anchor="end" />
          </g>
          {/* main / minor edge labels */}
          <g opacity={appear(f, 70)}>
            <line x1={tx - w / 2 - 6} y1={top - 50} x2={tx - w / 2 - 90} y2={top - 140} stroke={C.red} strokeWidth={3} />
            <circle cx={tx - w / 2 - 4} cy={top - 48} r={7} fill={C.red} />
            <Label x={tx - w / 2 - 95} y={top - 152} text="lưỡi chính" anchor="end" size={30} />
          </g>
          <g opacity={appear(f, 110)}>
            <line x1={tx + 40} y1={top - 4} x2={tx + 40} y2={top + 110} stroke="#ffffff" strokeWidth={3} />
            <circle cx={tx + 40} cy={top - 4} r={7} fill={C.red} />
            <rect x={tx - 60} y={top + 110} width={300} height={54} rx={10} fill="white" />
            <Label x={tx + 90} y={top + 148} text="lưỡi phụ: làm bóng" anchor="middle" size={29} />
          </g>
        </svg>
      </Stage>
      <Pill text="góc 90°: phay được cả mặt bậc rộng" at={40} dur={dur} />
      <Card
        rows={[
          ["LƯỠI CHÍNH", "trên mặt trụ hoặc mặt côn"],
          ["LƯỠI PHỤ", "ở mặt đầu, sửa bóng bề mặt"],
          ["ƯU ĐIỂM", "lượng cắt lớn, độ nhám thấp"],
        ]}
        at={52}
        dur={dur}
        gap={40}
      />
    </>
  );
};

const S5: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const top = 420;
  const bottom = 580;
  const tw = 110;
  const tx = interpolate(f, [10, dur * 0.62], [150, 700], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const flute = (f * 7) % 60;
  const xo = appear(f, Math.round(dur * 0.62), 14);
  return (
    <>
      <Header kicker="LOẠI 2" title="DAO PHAY NGÓN" sub="loại dùng nhiều nhất trên máy CNC" dur={dur} />
      <Stage dur={dur}>
        <svg width={1080} height={720} viewBox="0 0 1080 720">
          <Defs />
          <clipPath id="flutes">
            <rect x={tx - tw / 2} y={330} width={tw} height={bottom - 330} rx={6} />
          </clipPath>
          <rect x={60} y={top} width={960} height={230} fill="url(#block)" />
          {/* slot already cut */}
          <rect x={60} y={top} width={Math.max(0, tx - 60)} height={bottom - top} fill="#9da1a8" />
          <rect x={60} y={bottom - 8} width={Math.max(0, tx - 60)} height={8} fill="#8b8f96" />
          {/* shank */}
          <rect x={tx - 50} y={60} width={100} height={270} fill="url(#metal)" rx={5} />
          {/* fluted part */}
          <g clipPath="url(#flutes)">
            <rect x={tx - tw / 2} y={330} width={tw} height={bottom - 330} fill="url(#metal)" />
            {Array.from({ length: 8 }).map((_, i) => (
              <path
                key={i}
                d={`M${tx - tw / 2 - 40},${320 + i * 60 - flute} l ${tw + 80},-70 l 0,26 l ${-(tw + 80)},70 z`}
                fill="#3a3d42"
                opacity={0.75}
              />
            ))}
          </g>
          <g opacity={appear(f, 26)}>
            <line x1={tx - tw / 2 - 6} y1={400} x2={tx - tw / 2 - 90} y2={300} stroke={C.red} strokeWidth={3} />
            <Label x={tx - tw / 2 - 96} y={292} text="lưỡi xoắn: cắt êm" size={30} anchor="end" />
          </g>
          {/* no axial feed */}
          <g opacity={xo}>
            <line x1={tx} y1={bottom + 20} x2={tx} y2={bottom + 110} stroke={C.red} strokeWidth={6} markerEnd="url(#arrowR)" />
            <g transform={`translate(${tx} ${bottom + 66}) scale(${0.6 + 0.4 * xo})`}>
              <circle r={44} fill="white" stroke={C.red} strokeWidth={6} />
              <path d="M-20,-20 L20,20 M20,-20 L-20,20" stroke={C.red} strokeWidth={8} strokeLinecap="round" />
            </g>
            <Label x={tx - 70} y={bottom + 80} text="không ăn dao dọc trục" anchor="end" size={30} />
          </g>
        </svg>
      </Stage>
      <Pill text="tâm mặt đầu không có lưỡi cắt" at={Math.round(dur * 0.62)} dur={dur} />
      <Card
        rows={[
          ["LƯỠI CHÍNH", "trên mặt trụ, dạng xoắn"],
          ["DÙNG CHO", "rãnh, mặt bậc, mặt định hình"],
        ]}
        at={46}
        dur={dur}
        gap={50}
      />
    </>
  );
};

const S6: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const cx = 330;
  const top = 470;
  const depth = interpolate(f, [12, 70], [0, 70], { ...clamp, easing: ease });
  const discBottom = top + depth;
  const R = 230;
  const th = 64;
  const rot = f * 5;
  const glow = (at: number) => appear(f, at, 10);
  return (
    <>
      <Header kicker="LOẠI 3" title="DAO PHAY ĐĨA 3 MẶT" sub="bậc và rãnh nông trên máy phay ngang" dur={dur} titleSize={70} />
      <Stage dur={dur}>
        <svg width={1080} height={720} viewBox="0 0 1080 720">
          <Defs />
          {/* end view: disc edge-on on a horizontal arbor */}
          <rect x={60} y={top} width={540} height={200} fill="url(#block)" />
          <rect x={cx - th / 2} y={top} width={th} height={depth} fill="#9da1a8" />
          <rect x={70} y={discBottom - R - 22} width={520} height={44} fill="url(#metal)" rx={8} />
          <rect x={cx - th / 2} y={discBottom - 2 * R + 40} width={th} height={2 * R - 40} fill="url(#body)" rx={6} />
          <rect x={cx - th / 2 - 6} y={discBottom - 22} width={th + 12} height={22} fill="url(#insert)" rx={3} />
          {/* three cutting faces */}
          <g>
            <rect x={cx - th / 2 - 6} y={discBottom - 6} width={th + 12} height={10} fill={C.red} opacity={glow(24)} />
            <rect x={cx - th / 2 - 10} y={discBottom - 120} width={8} height={116} fill={C.red} opacity={glow(40)} />
            <rect x={cx + th / 2 + 2} y={discBottom - 120} width={8} height={116} fill={C.red} opacity={glow(40)} />
            <Label x={cx} y={top + 150} text="lưỡi chu vi" anchor="middle" size={30} o={glow(24)} />
            <Label x={cx - th / 2 - 20} y={discBottom - 140} text="lưỡi bên" anchor="end" size={30} o={glow(40)} />
            <Label x={cx + th / 2 + 20} y={discBottom - 140} text="lưỡi bên" size={30} o={glow(40)} />
          </g>
          {/* face-on inset: straight vs staggered teeth */}
          <g opacity={appear(f, 90)}>
            {[0, 1].map((k) => {
              const ix = 830;
              const iy = 170 + k * 300;
              const r = 105;
              return (
                <g key={k}>
                  <g transform={`rotate(${rot} ${ix} ${iy})`}>
                    {Array.from({ length: 16 }).map((_, i) => {
                      const a = (i / 16) * 360;
                      const off = k === 1 ? (i % 2 ? -8 : 8) : 0;
                      return (
                        <rect
                          key={i}
                          x={ix - 9 + off}
                          y={iy - r - 16}
                          width={18}
                          height={26}
                          fill={k === 1 && i % 2 ? "#c9ccd1" : "url(#insert)"}
                          transform={`rotate(${a} ${ix} ${iy})`}
                        />
                      );
                    })}
                    <circle cx={ix} cy={iy} r={r} fill="url(#disc)" />
                    <circle cx={ix} cy={iy} r={30} fill="url(#metal)" />
                  </g>
                  <Label x={ix} y={iy + r + 52} text={k === 0 ? "răng thẳng" : "răng so le"} anchor="middle" size={30} color={C.value} />
                </g>
              );
            })}
          </g>
        </svg>
      </Stage>
      <Pill text="lưỡi ở chu vi + 2 bên: cắt êm, bề mặt mịn" at={52} dur={dur} />
      <Card rows={[["MÁY DÙNG", "máy phay ngang"], ["GIA CÔNG", "mặt bậc, rãnh nông thông suốt"]]} at={64} dur={dur} gap={40} />
    </>
  );
};

const S7: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  // top view orbit
  const hx = 270;
  const hy = 330;
  const HR = 150;
  const tr = 62;
  const orbit = HR - tr - 6;
  const ang = interpolate(f, [16, dur - 10], [0, 3 * 360], clamp);
  const a = (ang * Math.PI) / 180 - Math.PI / 2;
  const toolX = hx + Math.cos(a) * orbit;
  const toolY = hy + Math.sin(a) * orbit;
  const trail = Array.from({ length: 60 }).map((_, i) => {
    const t = (Math.min(ang, 359) * i) / 59;
    const ra = (t * Math.PI) / 180 - Math.PI / 2;
    return `${i ? "L" : "M"}${hx + Math.cos(ra) * (HR - 4)},${hy + Math.sin(ra) * (HR - 4)}`;
  });
  // side section
  const prog = interpolate(f, [16, dur - 10], [0, 1], clamp);
  const wallL = 640;
  const wallR = 900;
  const yTop = 130;
  const yBot = 560;
  const pitch = 40;
  const reach = yTop + prog * (yBot - yTop);
  const teeth = (side: 1 | -1, x: number) => {
    const pts: string[] = [];
    for (let y = yTop; y <= yBot - pitch; y += pitch) {
      if (y > reach) break;
      pts.push(`M${x},${y} L${x + side * 22},${y + pitch / 2} L${x},${y + pitch}`);
    }
    return pts.join(" ");
  };
  const sway = Math.sin(a + Math.PI / 2) * 38;
  return (
    <>
      <Header kicker="LOẠI 4" title="DAO PHAY REN" sub="nội suy xoắn ốc G02 / G03" dur={dur} />
      <Stage dur={dur}>
        <svg width={1080} height={720} viewBox="0 0 1080 720">
          <Defs />
          {/* top view */}
          <rect x={hx - 210} y={hy - 210} width={420} height={420} fill="url(#block)" rx={6} />
          <circle cx={hx} cy={hy} r={HR} fill="#8f939a" />
          <path d={trail.join(" ")} stroke={C.red} strokeWidth={7} fill="none" />
          <g transform={`rotate(${f * 18} ${toolX} ${toolY})`}>
            <circle cx={toolX} cy={toolY} r={tr} fill="url(#disc)" />
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={toolX - 6} y={toolY - tr - 4} width={12} height={22} fill="url(#insert)" transform={`rotate(${i * 90} ${toolX} ${toolY})`} />
            ))}
          </g>
          <Label x={hx} y={hy + 270} text="nhìn từ trên" anchor="middle" size={28} color={C.label} italic />
          {/* side section */}
          <rect x={560} y={yTop} width={80} height={yBot - yTop} fill="url(#block)" />
          <rect x={wallR} y={yTop} width={80} height={yBot - yTop} fill="url(#block)" />
          <path d={teeth(1, wallL)} stroke="#6d7177" strokeWidth={5} fill="#c4c7cc" />
          <path d={teeth(-1, wallR)} stroke="#6d7177" strokeWidth={5} fill="#c4c7cc" />
          <g transform={`translate(${(wallL + wallR) / 2 + sway} 0)`}>
            <rect x={-26} y={120} width={52} height={Math.max(0, reach - 120)} fill="url(#metal)" />
            {Array.from({ length: 4 }).map((_, i) => (
              <path key={i} d={`M-40,${reach - 10 - i * pitch} L-62,${reach - 10 - i * pitch - pitch / 2} L-40,${reach - 10 - (i + 1) * pitch} L40,${reach - 10 - (i + 1) * pitch} L62,${reach - 10 - i * pitch - pitch / 2} L40,${reach - 10 - i * pitch} z`} fill="url(#body)" opacity={reach - 10 - (i + 1) * pitch > 40 ? 1 : 0} />
            ))}
          </g>
          <Label x={(wallL + wallR) / 2} y={yBot + 60} text="mặt cắt lỗ ren" anchor="middle" size={28} color={C.label} italic />
          <Label x={(wallL + wallR) / 2} y={70} text="3 trục liên động" anchor="middle" size={30} o={appear(f, 40)} />
        </svg>
      </Stage>
      <Pill text="CNC 3 trục chạy lệnh G02/G03 để tạo ren" at={36} dur={dur} />
      <Card rows={[["LỢI ÍCH", "giảm chi phí gia công ren"], ["HIỆU QUẢ", "năng suất cao, xử lý ren khó"]]} at={70} dur={dur} gap={60} />
    </>
  );
};

const S8: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const out = interpolate(f, [dur - 9, dur], [1, 0], clamp);
  const rows: [string, string, string][] = [
    ["Mặt phẳng lớn", "phay thô & tinh mặt", "Dao phay mặt đầu"],
    ["Rãnh, mặt bậc, biên dạng", "dùng nhiều nhất trên CNC", "Dao phay ngón"],
    ["Rãnh nông, bậc – máy ngang", "lưỡi chu vi + 2 bên", "Dao phay đĩa 3 mặt"],
    ["Ren trên CNC", "nội suy G02 / G03", "Dao phay ren"],
  ];
  const ats = [24, 70, 112, 170];
  return (
    <>
      <Header kicker="CHỌN NHANH" title="GIA CÔNG GÌ – DAO NÀO?" sub="lưu lại để dùng khi cần" dur={dur + 999} titleSize={66} />
      <div style={{ position: "absolute", top: 530, left: 90, right: 90, opacity: out }}>
        {rows.map(([t, s, tag], i) => {
          const sp = spring({ frame: f - ats[i], fps, config: { damping: 16, stiffness: 140 } });
          return (
            <div
              key={i}
              style={{
                background: "white",
                borderRadius: 14,
                borderTop: `6px solid ${C.cardTop}`,
                boxShadow: "0 14px 34px rgba(40,40,60,0.10)",
                padding: "22px 34px 24px",
                marginBottom: 26,
                opacity: Math.min(1, sp * 1.4),
                transform: `translateY(${(1 - sp) * 50}px)`,
              }}
            >
              <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 38, color: C.value }}>{t}</div>
              <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 26, color: C.label, marginTop: 2 }}>{s}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 14 }}>
                <svg width={70} height={20}>
                  <line x1={0} y1={10} x2={60} y2={10} stroke={C.red} strokeWidth={3} />
                  <path d="M56,3 L68,10 L56,17 z" fill={C.red} />
                </svg>
                <span
                  style={{
                    background: C.green,
                    color: "white",
                    fontFamily: SANS,
                    fontWeight: 700,
                    fontSize: 30,
                    padding: "6px 18px",
                    borderRadius: 6,
                  }}
                >
                  {tag}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <Pill text="lưu lại & theo dõi để xem tập tiếp theo" at={225} dur={dur + 999} top={1560} />
    </>
  );
};

const SCENES = [S1, S2, S3, S4, S5, S6, S7, S8];

export const DaoPhay: React.FC = () => {
  const f = useCurrentFrame();
  let start = 0;
  const starts = DUR.map((d) => {
    const s = start;
    start += d;
    return s;
  });
  const prog = f / TOTAL_FRAMES;
  return (
    <AbsoluteFill
      style={{ background: `linear-gradient(180deg, ${C.bgTop} 0%, ${C.bgMid} 45%, ${C.bgBot} 100%)` }}
    >
      {/* persistent brand mark */}
      <Img src={staticFile("daophay/logo.png")} style={{ position: "absolute", top: 130, left: 540 - 61, width: 122 }} />
      {SCENES.map((Scene, i) => (
        <Sequence key={i} from={starts[i]} durationInFrames={DUR[i]}>
          <Scene dur={DUR[i]} />
          <Sequence from={AUDIO_DELAY}>
            <Audio src={staticFile(`daophay/s${i + 1}.wav`)} />
          </Sequence>
        </Sequence>
      ))}
      {/* thin progress bar */}
      <div style={{ position: "absolute", top: 0, left: 0, height: 8, width: `${prog * 100}%`, background: C.red, opacity: 0.85 }} />
    </AbsoluteFill>
  );
};
