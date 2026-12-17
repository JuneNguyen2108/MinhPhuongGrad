import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/fonts";

const VI =
  "U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB";
const LATIN = "U+0000-00FF, U+0152-0153, U+02C6, U+02DA, U+02DC, U+2000-206F";
for (const [family, file] of [
  ["Vibes", "great-vibes"],
  ["Times", "tinos"],
]) {
  loadFont({ family, url: staticFile(`${file}-vietnamese.woff2`), unicodeRange: VI });
  loadFont({ family, url: staticFile(`${file}-latin.woff2`), unicodeRange: LATIN });
}

const PINK = "#F5DCE4";
const WINE = "#701D32";
const ROSE = "#AC667B";
const GOLD = "#C7A46A";
/* sampled from the sash in her photographs */
const SASH = "#0a3c72";
const SASH_LIGHT = "#1d5a98";
const SASH_DARK = "#052a54";

/* Everything ambient repeats on this period, so the end of the film can loop. */
export const PERIOD = 180;
export const INTRO = 150;

const soft = Easing.bezier(0.16, 1, 0.3, 1);
const inOut = Easing.bezier(0.65, 0, 0.35, 1);

const ramp = (
  f: number,
  from: number,
  to: number,
  a = 0,
  b = 1,
  easing: (n: number) => number = soft,
) =>
  interpolate(f, [from, to], [a, b], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

const wave = (f: number, turns: number, phase = 0) => Math.sin((f / PERIOD) * Math.PI * 2 * turns + phase);

/* The star embroidered on her sash. */
const starPath = (cx: number, cy: number, r: number) => {
  let d = "";
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const k = i % 4 === 0 ? 1 : i % 2 === 0 ? 0.44 : 0.14;
    d += `${i ? "L" : "M"}${cx + Math.sin(a) * r * k} ${cy - Math.cos(a) * r * k}`;
  }
  return `${d}Z`;
};

const Written: React.FC<{
  children: React.ReactNode;
  from: number;
  dur?: number;
  top: number;
  left?: number;
  width: number;
  size: number;
  color?: string;
}> = ({ children, from, dur = 36, top, left = 0, width, size, color = WINE }) => {
  const f = useCurrentFrame();
  const p = ramp(f, from, from + dur, -15, 108, inOut);
  const mask = `linear-gradient(96deg, #000 ${p}%, transparent ${p + 14}%)`;
  return (
    <div
      style={{
        position: "absolute",
        top,
        left,
        width,
        textAlign: "center",
        fontFamily: "Vibes",
        fontSize: size,
        lineHeight: 1.3,
        color,
        WebkitMaskImage: mask,
        maskImage: mask,
        textShadow: "0 2px 0 rgba(255,255,255,.7)",
      }}
    >
      {children}
    </div>
  );
};

const Glow: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(circle at ${x}px ${y}px, #fffafc 0, rgba(255,250,252,.75) 18%, rgba(245,220,228,0) 52%), ${PINK}`,
    }}
  />
);

/* Soft out-of-focus light, drifting. */
const Bokeh: React.FC<{ n?: number }> = ({ n = 16 }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  return (
    <AbsoluteFill>
      {new Array(n).fill(0).map((_, i) => {
        const s = 30 + random(`bs${i}`) * 130;
        const color = i % 3 === 0 ? "199,164,106" : "255,255,255";
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: random(`bx${i}`) * W - s / 2 + wave(f, 1, i) * 30,
              top: random(`by${i}`) * H - s / 2 + wave(f, 1, i * 2) * 45,
              width: s,
              height: s,
              borderRadius: "50%",
              background: `radial-gradient(circle, rgba(${color},${i % 3 === 0 ? 0.22 : 0.6}), rgba(${color},0) 68%)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

const Twinkles: React.FC<{ n?: number; from?: number }> = ({ n = 22, from = 30 }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      {new Array(n).fill(0).map((_, i) => {
        const pulse = Math.max(0, wave(f, 2 + (i % 3), random(`tp${i}`) * 7));
        return (
          <path
            key={i}
            d={starPath(random(`tx${i}`) * W, random(`ty${i}`) * H * 0.92, (10 + random(`ts${i}`) * 24) * (0.5 + pulse * 0.5))}
            fill={i % 2 ? "#fff" : GOLD}
            opacity={(0.15 + pulse * 0.85) * ramp(f, from, from + 30)}
          />
        );
      })}
    </svg>
  );
};

const CONFETTI = [GOLD, "#ffffff", ROSE, SASH_LIGHT, "#e79ab4", GOLD];

const Piece: React.FC<{ x: number; y: number; i: number; spin: number; o?: number }> = ({ x, y, i, spin, o = 1 }) => {
  const s = 12 + random(`cs${i}`) * 14;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: s,
        height: s * (i % 3 === 0 ? 2.1 : 1.3),
        background: CONFETTI[i % CONFETTI.length],
        borderRadius: i % 4 === 0 ? "50%" : 3,
        rotate: `${spin}deg`,
        scale: `${Math.cos((spin * Math.PI) / 90 + i)} 1`,
        opacity: o,
      }}
    />
  );
};

/* A few pieces that keep falling slowly. */
const Falling: React.FC<{ n?: number }> = ({ n = 26 }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  return (
    <AbsoluteFill>
      {new Array(n).fill(0).map((_, i) => {
        const t = (f / PERIOD + random(`fo${i}`)) % 1;
        return (
          <Piece
            key={i}
            i={i}
            x={random(`fx${i}`) * W + wave(f, 2, i) * 26}
            y={-60 + t * (H + 120)}
            spin={(f / PERIOD) * 360 * (i % 2 ? 2 : -2) + i * 40}
            o={0.85 * ramp(f, 40, 90)}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/* Two party poppers from the lower corners. */
const Poppers: React.FC<{ from: number }> = ({ from }) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const t = (f - from) / 30;
  if (t < 0 || t > 4) return null;
  return (
    <AbsoluteFill>
      {new Array(90).fill(0).map((_, i) => {
        const side = i % 2 ? 1 : -1;
        const angle = 0.12 + random(`pa${i}`) * 0.75;
        const speed = H * (0.55 + random(`pv${i}`) * 0.75);
        const drag = (1 - Math.exp(-2.1 * t)) / 2.1;
        const x = (side > 0 ? -20 : W + 20) + side * Math.sin(angle) * speed * drag * 1.15;
        const y = H * 0.93 - Math.cos(angle) * speed * drag * 1.9 + H * 0.13 * t * t;
        return <Piece key={i} i={i} x={x} y={y} spin={t * 260 * side + i * 33} o={ramp(f, from + 80, from + 115, 1, 0)} />;
      })}
    </AbsoluteFill>
  );
};

/* The blue sash, with her name, swept across the frame. */
const Sash: React.FC<{ y: number; t: number; x0: number; x1: number; nameAt: number; from: number }> = ({
  y,
  t,
  x0,
  x1,
  nameAt,
  from,
}) => {
  const f = useCurrentFrame();
  const { width: W, height: H } = useVideoConfig();
  const sway = wave(f, 2) * t * 0.05;
  const span = x1 - x0;
  const p = [
    [x0, y + t * 0.22],
    [x0 + span * 0.3, y - t * 0.3 + sway],
    [x0 + span * 0.68, y + t * 0.36 - sway],
    [x1, y - t * 0.2],
  ];
  const d = `M ${p[0]} C ${p[1]}, ${p[2]}, ${p[3]}`;
  const at = (k: number, axis: 0 | 1) =>
    (1 - k) ** 3 * p[0][axis] + 3 * (1 - k) ** 2 * k * p[1][axis] + 3 * (1 - k) * k * k * p[2][axis] + k ** 3 * p[3][axis];
  const draw = ramp(f, from, from + 44, 1, 0, inOut);
  const dash = { pathLength: 1, strokeDasharray: 1, strokeDashoffset: draw, fill: "none" } as const;
  const starAt = 0.14;
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, filter: "drop-shadow(0 18px 22px rgba(80,20,45,.35))" }}>
      <defs>
        <linearGradient id="sash" gradientUnits="userSpaceOnUse" x1={x0} x2={x1} y1="0" y2="0">
          <stop offset="0" stopColor={SASH_DARK} />
          <stop offset=".22" stopColor={SASH_LIGHT} />
          <stop offset=".42" stopColor={SASH} />
          <stop offset=".68" stopColor={SASH_LIGHT} />
          <stop offset=".86" stopColor={SASH} />
          <stop offset="1" stopColor={SASH_DARK} />
        </linearGradient>
      </defs>
      <path id="sashline" d={d} stroke="url(#sash)" strokeWidth={t} {...dash} />
      {[-0.39, 0.39].map((k) => (
        <path key={k} d={d} stroke="#fff" strokeWidth={t * 0.032} transform={`translate(0 ${t * k})`} {...dash} />
      ))}
      <path d={starPath(at(starAt, 0), at(starAt, 1), t * 0.3 * ramp(f, from + 24, from + 40))} fill="#fff" />
      <text fontFamily="Vibes" fontSize={t * (H > W ? 0.4 : 0.47)} fill="#fff" dy={-t * 0.04}>
        <textPath href="#sashline" startOffset={`${nameAt * 100}%`} textAnchor="middle">
          <tspan opacity={ramp(f, from + 30, from + 66)}>Nguyễn Ngọc Minh Phương</tspan>
        </textPath>
      </text>
      <text fontFamily="Times" fontSize={t * 0.165} letterSpacing={t * 0.028} fill="#fff" opacity={ramp(f, from + 56, from + 80)} dy={t * 0.27}>
        <textPath href="#sashline" startOffset={`${nameAt * 100}%`} textAnchor="middle">
          ACCOUNTING &amp; AUDITING
        </textPath>
      </text>
    </svg>
  );
};

/* Her one photograph. */
const Portrait: React.FC<{ x: number; h: number; bottom: number }> = ({ x, h, bottom }) => {
  const f = useCurrentFrame();
  const rise = ramp(f, 8, 58);
  return (
    <Img
      src={staticFile("cut-diploma.webp")}
      style={{
        position: "absolute",
        left: x,
        bottom,
        height: h,
        translate: `-50% ${(1 - rise) * 14}%`,
        scale: String(1.08 - 0.08 * ramp(f, 8, 100) + wave(f, 2) * 0.004),
        transformOrigin: "50% 100%",
        opacity: ramp(f, 8, 32),
        filter: `blur(${(1 - rise) * 18}px) drop-shadow(0 26px 34px rgba(110,35,65,.28))`,
        WebkitMaskImage: "linear-gradient(to bottom, #000 90%, transparent 100%)",
        maskImage: "linear-gradient(to bottom, #000 90%, transparent 100%)",
      }}
    />
  );
};

export const Opening: React.FC = () => {
  const f = useCurrentFrame();
  const { width: W, height: H, durationInFrames } = useVideoConfig();
  const tall = H > W;
  const x = tall ? W / 2 : W * 0.72;
  const textW = tall ? W : W * 0.5;
  const size = tall ? 200 : 210;
  return (
    <AbsoluteFill>
      <Glow x={x} y={H * 0.45} />
      <Bokeh />
      <Written from={14} top={tall ? 38 : 110} width={textW} size={size}>
        Graduation
      </Written>
      <Written from={32} top={tall ? 228 : 340} width={textW} size={size}>
        Ceremony
      </Written>
      <Portrait x={x} h={tall ? 1420 : 990} bottom={tall ? 190 : 74} />
      <Sash from={46} y={tall ? 1800 : 930} t={tall ? 210 : 188} x0={-60} x1={W + 60} nameAt={tall ? 0.505 : 0.33} />
      <div
        style={{
          position: "absolute",
          top: tall ? 1928 : 635,
          width: textW,
          textAlign: "center",
          fontFamily: "Times",
          fontSize: tall ? 74 : 64,
          color: WINE,
          letterSpacing: ramp(f, 72, 120, 34, 8),
          opacity: ramp(f, 72, 104),
        }}
      >
        26.12.2026
      </div>
      <Twinkles />
      <Falling />
      <Poppers from={40} />
      <Audio
        src={staticFile("film-music.mp3")}
        volume={(v) => interpolate(v, [durationInFrames - 45, durationInFrames - 1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
      />
    </AbsoluteFill>
  );
};
