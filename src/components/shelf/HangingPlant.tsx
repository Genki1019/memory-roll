import { useId } from "react";
import s from "./hanging-plant.module.css";

type Pt = readonly [number, number];
type Tone = "leaf" | "light" | "dark";

const LEAF_PATH = "M0 0 C -7 -2 -9 -11 0 -15 C 9 -11 7 -2 0 0 Z";
const TONES: Tone[] = ["leaf", "dark", "light"];
const POT = "M24 62 L76 62 L71 88 Q70 92 66 92 L34 92 Q30 92 29 88 Z";
const SOIL: Pt = [50, 57];

const VINES: { points: Pt[]; sway: 0 | 1 }[] = [
  { points: [[40, 57], [26, 55], [17, 63], [15, 80], [18, 100], [23, 120], [27, 140], [26, 160], [21, 180], [19, 196]], sway: 0 },
  { points: [[60, 57], [74, 55], [83, 64], [84, 82], [80, 102], [74, 122], [69, 140], [68, 158], [71, 172]], sway: 1 },
];

const CROWN: { tip: Pt; size: number }[] = [
  { tip: [27, 44], size: 1.05 },
  { tip: [36, 33], size: 1.2 },
  { tip: [50, 27], size: 1.3 },
  { tip: [64, 33], size: 1.2 },
  { tip: [73, 44], size: 1.05 },
  { tip: [43, 43], size: 0.95 },
  { tip: [57, 43], size: 0.95 },
];

const deg = (rad: number) => (rad * 180) / Math.PI;
const f = (n: number) => n.toFixed(1);

function smoothPath(p: Pt[]) {
  let d = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p2;
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)}, ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

function vineLeaves(points: Pt[], seed: number) {
  return points.slice(2).map((p, k) => {
    const prev = points[k + 1];
    const next = points[k + 3] ?? p;
    const len = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1;
    const side = (k + seed) % 2 === 0 ? 1 : -1;
    const nx = (-(next[1] - prev[1]) / len) * side;
    const ny = ((next[0] - prev[0]) / len) * side;
    const base: Pt = [p[0] + nx * 3.2, p[1] + ny * 3.2 + 1];
    return {
      stalk: `M${p[0]} ${p[1]} Q${f((p[0] + base[0]) / 2)} ${f(p[1] + 2)} ${f(base[0])} ${f(base[1])}`,
      base,
      angle: deg(Math.atan2(ny, nx)) + 90 + 35 * side,
      size: Math.max(0.55, 1 - k * 0.06),
      tone: TONES[(k + seed) % 3],
    };
  });
}

function Leaf({ at, angle, size, tone }: { at: Pt; angle: number; size: number; tone: Tone }) {
  return (
    <g transform={`translate(${f(at[0])} ${f(at[1])}) rotate(${f(angle)}) scale(${size.toFixed(2)})`}>
      <path d={LEAF_PATH} className={s.leaf} data-tone={tone} />
      <path d="M0 -1 L0 -12" className={s.leafVein} />
    </g>
  );
}

function PotAndCrown() {
  const shadeId = useId();

  return (
    <svg className={s.plant} viewBox="0 0 100 200" aria-hidden>
      <defs>
        <linearGradient id={shadeId} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="white" stopOpacity="0.35" />
          <stop offset="0.45" stopColor="white" stopOpacity="0" />
          <stop offset="1" stopColor="black" stopOpacity="0.14" />
        </linearGradient>
      </defs>

      <path d={POT} className={s.pot} />
      <path d={POT} fill={`url(#${shadeId})`} />
      <path d="M31 75 Q50 78 69 75" className={s.potStripe} />
      <path d="M21 56 Q50 53 79 56 L79 64 Q50 67 21 64 Z" className={s.potRim} />
      <ellipse cx="50" cy="57.5" rx="26" ry="3.2" className={s.soil} />

      {CROWN.map(({ tip, size }, i) => {
        const base: Pt = [SOIL[0] + (tip[0] - SOIL[0]) * 0.55, SOIL[1] + (tip[1] - SOIL[1]) * 0.55];
        const angle = deg(Math.atan2(tip[1] - SOIL[1], tip[0] - SOIL[0])) + 90;
        return (
          <g key={`${tip[0]}-${tip[1]}`}>
            <path
              d={`M${SOIL[0] + (i - 3) * 2} ${SOIL[1]} Q${f(SOIL[0] + (tip[0] - SOIL[0]) * 0.2)} ${f(base[1] + 4)} ${f(base[0])} ${f(base[1])}`}
              className={s.vineStem}
            />
            <Leaf at={base} angle={angle} size={size} tone={TONES[i % 3]} />
          </g>
        );
      })}
    </svg>
  );
}

function Vines() {
  return (
    <svg className={`${s.plant} ${s.front}`} viewBox="0 0 100 200" aria-hidden>
      {VINES.map((v, vi) => (
        <g key={vi} className={s.vine} data-sway={v.sway}>
          <path d={smoothPath(v.points)} className={s.vineStem} />
          {vineLeaves(v.points, vi).map((l, k) => (
            <g key={k}>
              <path d={l.stalk} className={s.leafStalk} />
              <Leaf at={l.base} angle={l.angle} size={l.size} tone={l.tone} />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

export function HangingPlant() {
  return (
    <>
      <PotAndCrown />
      <Vines />
    </>
  );
}
