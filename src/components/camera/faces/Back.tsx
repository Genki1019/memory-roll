"use client";

import { useAnimate, useReducedMotion } from "motion/react";
import type { MouseEvent } from "react";
import { leverPull } from "@/lib/motion-tokens";
import { back, body, rearScreen as s, side } from "../camera-geometry";
import { CameraDefs, Leather, MetalShell, edgeBand, makeRef, outline } from "../svg-parts";
import styles from "../instant-camera.module.css";

const W = body.width;
const H = body.height;
const { door, pad, keys, surround, recessW, dialGap, dialChord } = back;
const keySize = back.key.size;
const { dial, shoe, lever } = side;
const lockX = door.x + door.w / 2;
const knurlRows = Math.floor((dialChord * 2 - 16) / 8);

const { x: leverX, w: leverW, bulge: leverBulge, len: leverLen } = back.lever;
const r = body.radius;
const leverRight = W + leverBulge;
const leverPath = [
  `M${leverX + r} ${lever.top}`,
  `H${leverRight - r} Q${leverRight} ${lever.top} ${leverRight} ${lever.top + r}`,
  `V${lever.third} L${W} ${lever.third + leverBulge}`,
  `V${H - r} Q${W} ${H} ${W - r} ${H}`,
  `H${leverX + r} Q${leverX} ${H} ${leverX} ${H - r}`,
  `V${lever.top + r} Q${leverX} ${lever.top} ${leverX + r} ${lever.top} Z`,
].join(" ");
const printLabel = { x: leverX + leverW / 2 - 7, y: lever.top + leverLen / 2 + 20 };

const label = { fontFamily: "var(--font-label)", fill: "var(--cam-print)" } as const;

function KeyIcon({ part, cx, cy }: { part: string; cx: number; cy: number }) {
  const stroke = { fill: "none", stroke: "var(--cam-print)", strokeWidth: 4.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  if (part === "back-button") return <path d={`M${cx - 10} ${cy - 8} h14 a10 10 0 0 1 0 20 h-12 M${cx - 4} ${cy - 16} l-8 8 l8 8`} {...stroke} />;
  if (part === "play-button")
    return (
      <g>
        <rect x={cx - 15} y={cy - 15} width="30" height="30" rx="4" {...stroke} />
        <path d={`M${cx - 5} ${cy - 8} l13 8 l-13 8 z`} fill="var(--cam-print)" />
      </g>
    );
  return <path d={`M${cx} ${cy - 14} v28 M${cx - 14} ${cy} h28`} {...stroke} />;
}

export function BackFace({ prefix, onLeverPull }: { prefix: string; onLeverPull?: () => void }) {
  const ref = makeRef(prefix);
  const [leverScope, animate] = useAnimate();
  const reduced = useReducedMotion();

  const pull = async (e: MouseEvent) => {
    e.stopPropagation();
    if (!reduced) {
      const scale = leverPull.pulledScale;
      await animate(leverScope.current, { scaleY: scale, y: ((1 - scale) * leverLen) / 2 }, leverPull.pull);
    }
    onLeverPull?.();
    if (!reduced) await animate(leverScope.current, { scaleY: 1, y: 0 }, leverPull.release);
  };

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={styles.face} aria-hidden>
      <CameraDefs prefix={prefix} />
      <g data-part="camera-body-back">
        <g data-part="back-metal-frame">
          <MetalShell refFn={ref} />
        </g>

        <g data-part="rear-control-panel">
          <g data-part="film-door">
            <Leather refFn={ref} {...door} />
          </g>
          <g data-part="film-door-lock">
            <path d={`M${lockX - 64} ${door.y} h128 v20 a8 8 0 0 1 -8 8 h-112 a8 8 0 0 1 -8 -8 z`} fill="var(--cam-leather-lo)" stroke="var(--cam-line)" strokeWidth="2" />
            <rect x={lockX - 58} y={door.y + 5} width="94" height="16" rx="5" fill={ref("resin")} stroke="var(--cam-line)" strokeWidth="1.5" />
            {Array.from({ length: 11 }, (_, i) => (
              <path key={i} d={`M${lockX - 50 + i * 8} ${door.y + 8} v10`} stroke="var(--cam-line)" strokeWidth="2" />
            ))}
          </g>
        </g>

        <g data-part="rear-surround">
          <rect x={surround.x + 4} y={surround.y + 10} width={surround.w} height={surround.h} rx={surround.r} fill="var(--cam-shade)" opacity="0.35" filter={ref("soft")} />
          <Leather refFn={ref} {...surround} />
          <rect x={surround.x + 3} y={surround.y + 3} width={surround.w - 6} height={surround.h - 6} rx={surround.r - 3} fill="none" stroke="var(--cam-glint)" strokeOpacity="0.12" strokeWidth="3" />
        </g>

        <g data-part="rear-screen-frame">
          <rect x={s.x - 24} y={s.y - 24} width={s.width + 48} height={s.height + 48} rx="22" fill="var(--cam-leather-lo)" {...outline} />
          <rect x={s.x - 6} y={s.y - 6} width={s.width + 12} height={s.height + 12} rx={s.radius + 4} fill="var(--cam-shade)" />
          <rect data-part="rear-screen-viewport" x={s.x} y={s.y} width={s.width} height={s.height} rx={s.radius} fill="var(--cam-screen-off)" />
        </g>

        <g data-part="rear-buttons">
          <g data-part="select-button">
            <circle cx={pad.cx + 3} cy={pad.cy + 7} r={pad.r} fill="var(--cam-shade)" opacity="0.4" />
            <circle cx={pad.cx} cy={pad.cy} r={pad.r} fill={ref("resin")} {...outline} />
            <circle cx={pad.cx} cy={pad.cy} r={pad.r - 7} fill="none" stroke="var(--cam-glint)" strokeOpacity="0.1" strokeWidth="3" />
          </g>
          <g data-part="menu-ok-button" className={styles.press}>
            <circle cx={pad.cx} cy={pad.cy} r={pad.center} fill={ref("resin")} {...outline} />
            <ellipse cx={pad.cx - 8} cy={pad.cy - 14} rx="11" ry="5" fill="var(--cam-glint)" opacity="0.18" />
            <text x={pad.cx} y={pad.cy - 2} textAnchor="middle" fontSize="13" fontWeight="700" {...label}>MENU</text>
            <text x={pad.cx} y={pad.cy + 14} textAnchor="middle" fontSize="13" fontWeight="700" {...label}>OK</text>
          </g>
          {keys.map(({ part, cx }) => (
            <g key={part} data-part={part} className={styles.press}>
              <rect x={cx - keySize / 2 + 2} y={pad.cy - keySize / 2 + 5} width={keySize} height={keySize} rx={back.key.radius} fill="var(--cam-shade)" opacity="0.4" />
              <rect x={cx - keySize / 2} y={pad.cy - keySize / 2} width={keySize} height={keySize} rx={back.key.radius} fill={ref("resin")} {...outline} />
              <KeyIcon part={part} cx={cx} cy={pad.cy} />
            </g>
          ))}
        </g>

        <g data-part="back-side-parts">
          <g data-part="film-dial">
            <rect x={W - recessW} y={dial.cy - dialChord - dialGap} width={recessW} height={(dialChord + dialGap) * 2} rx="6" fill="var(--cam-leather-lo)" stroke="var(--cam-line)" strokeWidth="2.5" />
            <rect x={W - recessW + 8} y={dial.cy - dialChord} width={recessW - 8} height={dialChord * 2} rx="8" fill={ref("metal-side")} {...outline} />
            {Array.from({ length: knurlRows }, (_, i) => (
              <path key={i} d={`M${W - recessW + 12} ${dial.cy - dialChord + 10 + i * 8} H${W - 4}`} stroke="var(--cam-line-soft)" strokeWidth="2.5" />
            ))}
          </g>
          <g data-part="accessory-shoe">
            <rect x={W - recessW} y={shoe.y} width={recessW} height={shoe.h} rx="4" fill="var(--cam-leather-lo)" stroke="var(--cam-line)" strokeWidth="2.5" />
            <rect x={W - recessW + 14} y={shoe.y + shoe.lip} width={recessW - 14} height={shoe.h - shoe.lip * 2} fill="var(--cam-hole)" />
            <path d={`M${W - recessW + 14} ${shoe.y + shoe.lip + 2} H${W}`} stroke="var(--cam-shade)" strokeOpacity="0.6" strokeWidth="4" />
          </g>
          <g data-part="print-lever">
            <rect data-part="lever-finger-recess" x={leverX} y={lever.top - leverW - 10} width={leverW} height={leverLen + leverW + 6} rx="4" fill="var(--cam-leather-lo)" stroke="var(--cam-line)" strokeWidth="2.5" />
            <g ref={leverScope} onClick={pull} className={styles.lever}>
              <clipPath id={`${prefix}-lever-clip`}>
                <path d={leverPath} />
              </clipPath>
              <path d={leverPath} fill={ref("metal-side")} {...outline} />
              <rect
                x={leverX}
                y={H - edgeBand}
                width={leverRight - leverX}
                height={edgeBand}
                fill={ref("edge-bottom")}
                clipPath={`url(#${prefix}-lever-clip)`}
              />
              <text
                x={printLabel.x}
                y={printLabel.y}
                transform={`rotate(90 ${printLabel.x} ${printLabel.y})`}
                textAnchor="middle"
                fontSize="20"
                letterSpacing="3"
                fontWeight="700"
                fill="var(--cam-line)"
                fontFamily="var(--font-label)"
              >
                PRINT →
              </text>
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}

export function ScreenGlass({ prefix }: { prefix: string }) {
  return (
    <svg viewBox={`0 0 ${s.width} ${s.height}`} preserveAspectRatio="none" className={styles.face} aria-hidden data-part="rear-screen-glass">
      <defs>
        <linearGradient id={`${prefix}-glare`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--cam-glint)" stopOpacity="0.2" />
          <stop offset="0.4" stopColor="var(--cam-glint)" stopOpacity="0.05" />
          <stop offset="0.41" stopColor="var(--cam-glint)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width={s.width} height={s.height} rx={s.radius} fill={`url(#${prefix}-glare)`} />
      <rect x="1.5" y="1.5" width={s.width - 3} height={s.height - 3} rx={s.radius} fill="none" stroke="var(--cam-glint)" strokeOpacity="0.14" strokeWidth="3" />
      <path d={`M${s.width * 0.6} 0 L${s.width * 0.8} 0 L${s.width * 0.45} ${s.height} L${s.width * 0.35} ${s.height} Z`} fill="var(--cam-glint)" opacity="0.04" />
    </svg>
  );
}
