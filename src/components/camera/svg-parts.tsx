import { body, side } from "./camera-geometry";

export type Ref = (name: string) => string;

export const makeRef = (prefix: string): Ref => (name) => `url(#${prefix}-${name})`;

export const outline = { stroke: "var(--cam-line)", strokeWidth: "var(--cam-line-w)" } as const;

const l = { metal: { x1: 0, y1: 0, x2: 0.35, y2: 1 }, knob: { cx: 0.35, cy: 0.3 } };

export function CameraDefs({ prefix }: { prefix: string }) {
  const id = (name: string) => `${prefix}-${name}`;
  return (
    <defs>
      <linearGradient id={id("metal")} {...l.metal}>
        <stop offset="0" stopColor="var(--cam-silver-hi)" />
        <stop offset="0.35" stopColor="var(--cam-silver)" />
        <stop offset="0.62" stopColor="var(--cam-silver-mid)" />
        <stop offset="0.8" stopColor="var(--cam-silver)" />
        <stop offset="1" stopColor="var(--cam-silver-lo)" />
      </linearGradient>
      <linearGradient id={id("metal-side")} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="var(--cam-silver-lo)" />
        <stop offset="0.25" stopColor="var(--cam-silver)" />
        <stop offset="0.5" stopColor="var(--cam-silver-hi)" />
        <stop offset="0.75" stopColor="var(--cam-silver)" />
        <stop offset="1" stopColor="var(--cam-silver-lo)" />
      </linearGradient>
      <radialGradient id={id("metal-knob")} {...l.knob} r="0.8">
        <stop offset="0" stopColor="var(--cam-silver-hi)" />
        <stop offset="0.55" stopColor="var(--cam-silver)" />
        <stop offset="1" stopColor="var(--cam-silver-lo)" />
      </radialGradient>
      <linearGradient id={id("leather")} {...l.metal}>
        <stop offset="0" stopColor="var(--cam-leather-hi)" />
        <stop offset="0.45" stopColor="var(--cam-leather)" />
        <stop offset="1" stopColor="var(--cam-leather-lo)" />
      </linearGradient>
      <radialGradient id={id("resin")} {...l.knob} r="0.85">
        <stop offset="0" stopColor="var(--cam-resin-hi)" />
        <stop offset="1" stopColor="var(--cam-resin)" />
      </radialGradient>
      <radialGradient id={id("glass")} cx="0.45" cy="0.42" r="0.6">
        <stop offset="0" stopColor="var(--cam-glass-deep)" />
        <stop offset="0.55" stopColor="var(--cam-glass)" />
        <stop offset="0.85" stopColor="var(--cam-glass-deep)" />
        <stop offset="1" stopColor="var(--cam-shade)" />
      </radialGradient>
      <linearGradient id={id("edge-top")} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--cam-glint)" stopOpacity="0.95" />
        <stop offset="0.35" stopColor="var(--cam-glint)" stopOpacity="0.5" />
        <stop offset="1" stopColor="var(--cam-glint)" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={id("edge-bottom")} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--cam-shade)" stopOpacity="0" />
        <stop offset="0.6" stopColor="var(--cam-shade)" stopOpacity="0.2" />
        <stop offset="1" stopColor="var(--cam-shade)" stopOpacity="0.55" />
      </linearGradient>
      <linearGradient id={id("flash")} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--cam-flash)" />
        <stop offset="1" stopColor="var(--cam-flash-lo)" />
      </linearGradient>
      <filter id={id("grain")} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" />
        <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 -0.42" />
        <feComposite in2="SourceGraphic" operator="in" />
      </filter>
      <filter id={id("soft")} x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="6" />
      </filter>
    </defs>
  );
}

export function Knurl({ cx, cy, r, count, len }: { cx: number; cy: number; r: number; count: number; len: number }) {
  return (
    <g stroke="var(--cam-line-soft)" strokeWidth="2.5" strokeLinecap="round">
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        return (
          <line
            key={i}
            x1={(cx + c * r).toFixed(1)}
            y1={(cy + s * r).toFixed(1)}
            x2={(cx + c * (r - len)).toFixed(1)}
            y2={(cy + s * (r - len)).toFixed(1)}
          />
        );
      })}
    </g>
  );
}

export const edgeBand = side.corner * 1.4;

export function MetalShell({ refFn }: { refFn: Ref }) {
  return (
    <>
      <rect width={body.width} height={body.height} rx={body.radius} fill={refFn("metal")} {...outline} />
      <rect width={body.width} height={edgeBand} rx={body.radius} fill={refFn("edge-top")} />
      <rect y={body.height - edgeBand} width={body.width} height={edgeBand} rx={body.radius} fill={refFn("edge-bottom")} />
    </>
  );
}

export function Leather({ refFn, x, y, w, h, r }: { refFn: Ref; x: number; y: number; w: number; h: number; r: number }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={r} fill={refFn("leather")} {...outline} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill="var(--cam-glint)" filter={refFn("grain")} opacity="0.5" />
    </>
  );
}
