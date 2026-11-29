import { body, front } from "../camera-geometry";
import { CameraDefs, Knurl, Leather, MetalShell, makeRef, outline } from "../svg-parts";
import styles from "../instant-camera.module.css";

const { panel, lens, flash, shutter, mirror, power, stripX } = front;

const arcPath = (cx: number, cy: number, r: number, fromDeg: number, toDeg: number) => {
  const pt = (deg: number) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)].map((v) => v.toFixed(1)).join(" ");
  return `M${pt(fromDeg)} A${r} ${r} 0 0 1 ${pt(toDeg)}`;
};

export function FrontFace({ prefix }: { prefix: string }) {
  const ref = makeRef(prefix);
  const circle = (r: number) => ({ cx: lens.cx, cy: lens.cy, r });
  return (
    <svg viewBox={`0 0 ${body.width} ${body.height}`} className={styles.face} aria-hidden>
      <CameraDefs prefix={prefix} />
      <g data-part="camera-body-front">
        <g data-part="front-metal-frame">
          <MetalShell refFn={ref} />
        </g>

        <g data-part="front-panel">
          <Leather refFn={ref} {...panel} />
        </g>

        <g data-part="front-lens">
          <circle cx={lens.cx + 8} cy={lens.cy + 12} r={lens.dial + 4} fill="var(--cam-shade)" opacity="0.4" filter={ref("soft")} />
          <circle {...circle(lens.dial)} fill={ref("metal-knob")} {...outline} />
          <Knurl cx={lens.cx} cy={lens.cy} r={lens.dial - 2} count={140} len={15} />
          <circle {...circle(lens.barrel)} fill={ref("metal")} stroke="var(--cam-line)" strokeWidth="3" />
          <circle {...circle(lens.ring)} fill={ref("resin")} {...outline} />
          <circle {...circle(lens.ring - 40)} fill="none" stroke="var(--cam-glint)" strokeOpacity="0.06" strokeWidth="3" />
          <path id={`${prefix}-lens-text`} d={`M${lens.cx - 186} ${lens.cy} a186 186 0 1 1 372 0 a186 186 0 1 1 -372 0`} fill="none" />
          <text fontSize="17" letterSpacing="3" fill="var(--cam-print)" fontFamily="var(--font-label)">
            <textPath href={`#${prefix}-lens-text`} startOffset="3%">
              MASTER OF MEMORY LENS · 28mm · 1:2.0
            </textPath>
          </text>
          <circle {...circle(lens.glass)} fill={ref("glass")} stroke="var(--cam-line)" strokeWidth="3" />
          {[118, 96, 76, 58].map((r, i) => (
            <circle key={r} {...circle(r)} fill="none" stroke={i % 2 ? "var(--cam-glass-tint-3)" : "var(--cam-glass-tint-1)"} strokeOpacity="0.28" strokeWidth="2.5" />
          ))}
          <circle {...circle(22)} fill="var(--cam-glass-deep)" />
          <path d={`M${lens.cx - 104} ${lens.cy - 40} a112 112 0 0 1 72 -66`} stroke="var(--cam-glint)" strokeOpacity="0.75" strokeWidth="13" strokeLinecap="round" fill="none" />
          <circle cx={lens.cx - 6} cy={lens.cy - 110} r="9" fill="var(--cam-glint)" opacity="0.8" />
          <ellipse cx={lens.cx + 52} cy={lens.cy + 60} rx="34" ry="15" transform={`rotate(-35 ${lens.cx + 52} ${lens.cy + 60})`} fill="var(--cam-glass-tint-2)" opacity="0.35" />
          <ellipse cx={lens.cx + 24} cy={lens.cy + 92} rx="20" ry="7" transform={`rotate(-20 ${lens.cx + 24} ${lens.cy + 92})`} fill="var(--cam-glass-tint-3)" opacity="0.35" />
        </g>

        <g data-part="front-flash">
          <rect x={flash.x} y={flash.y} width={flash.w} height={flash.h} rx="22" fill={ref("leather")} {...outline} />
          <rect x={flash.x + 14} y={flash.y + 14} width={flash.w - 28} height={flash.h - 82} rx="16" fill={ref("flash")} stroke="var(--cam-line-soft)" strokeWidth="2" />
          {Array.from({ length: 6 }, (_, i) => (
            <path key={i} d={`M${flash.x + 18} ${flash.y + 34 + i * 20} h${flash.w - 36}`} stroke="var(--cam-flash-lo)" strokeWidth="3" opacity="0.7" />
          ))}
          <rect x={flash.x + 22} y={flash.y + 22} width="14" height="60" rx="7" fill="var(--cam-glint)" opacity="0.9" />
          <g data-part="self-timer-lamp">
            <rect x={flash.x + 22} y={flash.y + flash.h - 52} width={flash.w - 44} height="28" rx="14" fill="var(--cam-lamp-red)" stroke="var(--cam-line)" strokeWidth="2.5" />
            <rect x={flash.x + 32} y={flash.y + flash.h - 46} width="34" height="7" rx="3.5" fill="var(--cam-glint)" opacity="0.6" />
          </g>
        </g>

        <g data-part="front-shutter" className={styles.press}>
          <circle cx={stripX + 3} cy={shutter.cy + 6} r={shutter.r} fill="var(--cam-shade)" opacity="0.25" />
          <circle cx={stripX} cy={shutter.cy} r={shutter.r} fill={ref("metal-side")} {...outline} />
          <circle cx={stripX} cy={shutter.cy} r={shutter.r - 14} fill={ref("metal-knob")} stroke="var(--cam-line)" strokeWidth="2.5" />
          <circle cx={stripX} cy={shutter.cy} r={shutter.r - 28} fill={ref("metal-knob")} stroke="var(--cam-line-soft)" strokeWidth="2" />
          <ellipse cx={stripX - 18} cy={shutter.cy - 22} rx="20" ry="10" transform={`rotate(-30 ${stripX - 18} ${shutter.cy - 22})`} fill="var(--cam-glint)" opacity="0.9" />
        </g>

        <g data-part="selfie-mirror">
          <rect x={stripX - mirror.w / 2} y={mirror.cy - mirror.h / 2} width={mirror.w} height={mirror.h} rx="24" fill={ref("metal-side")} {...outline} />
          <clipPath id={`${prefix}-mirror-clip`}>
            <rect x={stripX - mirror.w / 2 + 10} y={mirror.cy - mirror.h / 2 + 10} width={mirror.w - 20} height={mirror.h - 20} rx="16" />
          </clipPath>
          <rect x={stripX - mirror.w / 2 + 10} y={mirror.cy - mirror.h / 2 + 10} width={mirror.w - 20} height={mirror.h - 20} rx="16" fill={ref("metal")} stroke="var(--cam-line-soft)" strokeWidth="2" />
          <g clipPath={`url(#${prefix}-mirror-clip)`}>
            <path d={`M${stripX + 4} ${mirror.cy - 54} l30 0 l-44 108 l-30 0 z`} fill="var(--cam-glint)" opacity="0.6" />
            <path d={`M${stripX - 26} ${mirror.cy - 54} l10 0 l-30 74 l-10 0 z`} fill="var(--cam-glint)" opacity="0.45" />
          </g>
        </g>

        <g data-part="front-dials">
          <g data-part="power-switch">
            <circle cx={power.cx + 3} cy={power.cy + 6} r={power.r} fill="var(--cam-shade)" opacity="0.35" />
            <circle cx={power.cx} cy={power.cy} r={power.r} fill={ref("resin")} {...outline} />
            <Knurl cx={power.cx} cy={power.cy} r={power.r - 2} count={56} len={10} />
            <circle cx={power.cx} cy={power.cy} r={power.r - 13} fill="var(--cam-leather-lo)" stroke="var(--cam-line)" strokeWidth="2.5" />
            <circle cx={power.cx - 1} cy={power.cy - 1} r={power.r - 13} fill="none" stroke="var(--cam-glint)" strokeOpacity="0.12" strokeWidth="2" />
            <path id={`${prefix}-power-text`} d={arcPath(power.cx, power.cy, 38, 95, 215)} fill="none" />
            <text fontSize="13" letterSpacing="1.5" fill="var(--cam-print)" fontFamily="var(--font-label)" fontWeight="700">
              <textPath href={`#${prefix}-power-text`}>OFF · ON</textPath>
            </text>
          </g>
        </g>

        <g data-part="front-logo">
          <text
            x={stripX + 12}
            y={body.height - 120}
            transform={`rotate(-90 ${stripX + 12} ${body.height - 120})`}
            fontSize="34"
            letterSpacing="4"
            fill="var(--cam-line)"
            fontFamily="var(--font-title)"
            fontWeight="700"
          >
            Master of Memory
          </text>
          <rect x={panel.x + panel.w - 154} y={panel.y + 40} width="112" height="62" rx="10" fill="none" stroke="var(--cam-print)" strokeWidth="2.5" />
          <text x={panel.x + panel.w - 98} y={panel.y + 86} textAnchor="middle" fontSize="40" letterSpacing="2" fill="var(--cam-print)" fontFamily="var(--font-title)" fontWeight="700">
            MM
          </text>
        </g>
      </g>
    </svg>
  );
}
