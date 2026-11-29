import { flip, type FlipShape } from "@/lib/motion-tokens";

const N = flip.strips;

function absoluteAngle(t: number, dir: 1 | -1, shape: FlipShape, i: number): number {
  if (shape.kind === "fold") {
    const r = shape.radius;
    const foldAt = 1 + r / 2 - t * (1 + r);
    const x = (i + 0.5) / N;
    const s = Math.min(Math.max((x - foldAt) / r + 0.5, 0), 1);
    return 180 * s * s * (3 - 2 * s);
  }
  const bend = Math.sin(t * Math.PI) * shape.bendDeg * dir;
  return Math.min(Math.max(t * 180 + bend * ((i + 1) / N) ** 1.6, 0), 180);
}

export function stripAngles(p: number, dir: 1 | -1, shape: FlipShape): number[] {
  const t = Math.min(Math.max(p, 0), 1);
  const out: number[] = [];
  let prev = 0;
  for (let i = 0; i < N; i++) {
    const absolute = absoluteAngle(t, dir, shape, i);
    out.push(absolute - prev);
    prev = absolute;
  }
  return out;
}

type FaceLighting = { shade: number[]; sheen: number[] };
export type LeafLighting = { front: FaceLighting; back: FaceLighting };

export function leafLighting(p: number, dir: 1 | -1, shape: FlipShape): LeafLighting {
  const a = stripAngles(p, dir, shape);
  const cum: number[] = [];
  a.reduce((sum, deg, i) => (cum[i] = sum + deg), 0);
  const front: FaceLighting = { shade: [], sheen: [] };
  const back: FaceLighting = { shade: [], sheen: [] };
  for (let k = 0; k <= N; k++) {
    const angle = k === 0 ? cum[0] : k === N ? cum[N - 1] : (cum[k - 1] + cum[k]) / 2;
    const f = faceLight(angle, "front");
    const b = faceLight(angle, "back");
    front.shade.push(f.shade);
    front.sheen.push(f.sheen);
    back.shade.push(b.shade);
    back.sheen.push(b.sheen);
  }
  return { front, back };
}

export function edgeProjection(p: number, dir: 1 | -1, shape: FlipShape): number {
  const a = stripAngles(p, dir, shape);
  let cum = 0;
  let x = 0;
  for (const deg of a) {
    cum += deg;
    x += Math.cos((cum * Math.PI) / 180) / N;
  }
  return x;
}

const LX = -0.45;
const LZ = 0.89;

function faceLight(angleDeg: number, face: "front" | "back") {
  const r = (angleDeg * Math.PI) / 180;
  const nx = face === "front" ? -Math.sin(r) : Math.sin(r);
  const nz = face === "front" ? Math.cos(r) : -Math.cos(r);
  const b = nx * LX + nz * LZ;
  return {
    shade: Math.min(0.55, Math.max(0, (LZ - b) * 0.42)),
    sheen: Math.min(0.35, Math.max(0, (b - LZ) * 2.2)),
  };
}

export function progressForEdge(edge: number, dir: 1 | -1, shape: FlipShape): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (edgeProjection(mid, dir, shape) > edge) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
