import { body, side } from "../camera-geometry";
import { CameraDefs, Knurl, Leather, makeRef, outline, type Ref } from "../svg-parts";
import styles from "../instant-camera.module.css";

const d = body.depth;
const h = body.height;
const mid = d / 2;
const { corner, panel, dial, shoe, reset, bigButton, lever } = side;
const pivot = { cx: lever.pivotR, cy: h - lever.pivotR };
const { plateW } = lever;

function ControlSide({ refFn, clip }: { refFn: Ref; clip: string }) {
  return (
    <g data-part="side-buttons">
      <g data-part="film-dial">
        <circle cx={dial.cx} cy={dial.cy} r={dial.r + dial.collar} fill="var(--cam-leather-lo)" clipPath={clip} />
        <circle cx={dial.cx + 3} cy={dial.cy + 6} r={dial.r} fill="var(--cam-shade)" opacity="0.35" />
        <circle cx={dial.cx} cy={dial.cy} r={dial.r} fill={refFn("metal-knob")} {...outline} />
        <Knurl cx={dial.cx} cy={dial.cy} r={dial.r - 3} count={60} len={18} />
        <circle cx={dial.cx} cy={dial.cy} r={dial.r - 24} fill={refFn("metal")} stroke="var(--cam-line-soft)" strokeWidth="2" />
      </g>

      <g data-part="accessory-shoe">
        <rect x="0" y={shoe.y} width={shoe.w} height={shoe.h} fill="var(--cam-leather-lo)" {...outline} />
        <rect x="0" y={shoe.y + shoe.lip} width={shoe.w - 16} height={shoe.h - shoe.lip * 2} fill="var(--cam-hole)" />
        <path d={`M0 ${shoe.y + shoe.lip} H${shoe.w - 16} M0 ${shoe.y + shoe.h - shoe.lip} H${shoe.w - 16}`} stroke="var(--cam-glint)" strokeOpacity="0.14" strokeWidth="2" />
      </g>

      <g data-part="effect-reset-button" className={styles.press}>
        <circle cx={mid} cy={reset.cy} r={reset.r} fill={refFn("metal-knob")} {...outline} />
      </g>
      <g data-part="side-big-button" className={styles.press}>
        <circle cx={mid + 2} cy={bigButton.cy + 5} r={bigButton.r} fill="var(--cam-shade)" opacity="0.35" />
        <circle cx={mid} cy={bigButton.cy} r={bigButton.r} fill={refFn("metal-knob")} {...outline} />
        <circle cx={mid} cy={bigButton.cy} r={bigButton.r - 14} fill="none" stroke="var(--cam-line-soft)" strokeWidth="2" />
      </g>

      <rect data-part="lever-finger-recess" x="0" y={lever.top - lever.armW - 10} width={lever.armW + 12} height={lever.armW + 4} rx="4" fill="var(--cam-leather-lo)" stroke="var(--cam-line)" strokeWidth="2.5" />
      <g data-part="print-lever">
        <path
          d={`M0 ${lever.top} H${plateW} V${lever.third} L${lever.armW} ${lever.third + lever.armW - plateW} Q${lever.armW} ${pivot.cy - lever.pivotR} ${pivot.cx} ${pivot.cy - lever.pivotR} A${lever.pivotR} ${lever.pivotR} 0 1 1 0 ${pivot.cy} Z`}
          fill={refFn("metal-knob")}
          {...outline}
          strokeLinejoin="round"
        />
        <path d={`M${plateW - 4} ${lever.top + 6} V${lever.third}`} stroke="var(--cam-glint)" strokeOpacity="0.6" strokeWidth="2.5" />
        <circle cx={pivot.cx} cy={pivot.cy} r={lever.pivotR - 20} fill={refFn("metal")} stroke="var(--cam-line-soft)" strokeWidth="2" />
      </g>
    </g>
  );
}

export function SideFace({ prefix, face }: { prefix: string; face: "left" | "right" }) {
  const ref = makeRef(prefix);
  return (
    <svg viewBox={`0 0 ${d} ${h}`} className={styles.face} aria-hidden>
      <CameraDefs prefix={prefix} />
      <defs>
        <clipPath id={`${prefix}-side-clip`}>
          <rect width={d} height={h} rx={corner} />
        </clipPath>
      </defs>
      <g data-part="camera-side" data-side={face}>
        <rect width={d} height={h} rx={corner} fill={ref("metal-side")} {...outline} />
        <rect width={d} height={h} rx={corner} fill={face === "left" ? "var(--cam-glint)" : "var(--cam-shade)"} opacity={face === "left" ? 0.12 : 0.1} />
        <g data-part="side-panel">
          <Leather refFn={ref} {...panel} />
        </g>
        {face === "left" && <ControlSide refFn={ref} clip={`url(#${prefix}-side-clip)`} />}
      </g>
    </svg>
  );
}
