"use client";

import { motion, useTransform, type MotionValue } from "motion/react";
import type { ReactNode } from "react";
import { flip, type FlipShape } from "@/lib/motion-tokens";
import { leafLighting, stripAngles, type LeafLighting } from "./flip-math";
import s from "./flip-leaf.module.css";

type Faces = {
  front: (columns: readonly [boolean, boolean]) => ReactNode;
  back: (columns: readonly [boolean, boolean]) => ReactNode;
};

type Props = Faces & { progress: MotionValue<number>; dir: 1 | -1; shape: FlipShape };

const COLUMNS: readonly (readonly [number, number])[] = [
  [0.02, 0.5],
  [0.5, 0.98],
];

function columnsIn(from: number, to: number) {
  return COLUMNS.map(([a, b]) => a < to && b > from) as unknown as readonly [boolean, boolean];
}

export function FlipLeaf({ progress, dir, shape, front, back }: Props) {
  const lighting = useTransform(progress, (p) => leafLighting(p, dir, shape));
  return (
    <div className={s.leaf} style={{ "--strip-w": `calc(var(--page-w) / ${flip.strips})` } as React.CSSProperties}>
      <Strip index={0} progress={progress} lighting={lighting} dir={dir} shape={shape} front={front} back={back} />
    </div>
  );
}

function Strip({
  index,
  progress,
  lighting,
  dir,
  shape,
  front,
  back,
}: Faces & { index: number; progress: MotionValue<number>; lighting: MotionValue<LeafLighting>; dir: 1 | -1; shape: FlipShape }) {
  const n = flip.strips;
  const rotateY = useTransform(progress, (p) => -stripAngles(p, dir, shape)[index]);
  const fShadeL = useTransform(lighting, (l) => l.front.shade[index]);
  const fShadeR = useTransform(lighting, (l) => l.front.shade[index + 1]);
  const fSheenL = useTransform(lighting, (l) => l.front.sheen[index]);
  const fSheenR = useTransform(lighting, (l) => l.front.sheen[index + 1]);
  const bShadeL = useTransform(lighting, (l) => l.back.shade[index + 1]);
  const bShadeR = useTransform(lighting, (l) => l.back.shade[index]);
  const bSheenL = useTransform(lighting, (l) => l.back.sheen[index + 1]);
  const bSheenR = useTransform(lighting, (l) => l.back.sheen[index]);

  const frontCols = columnsIn(index / n, (index + 1) / n);
  const backCols = columnsIn(1 - (index + 1) / n, 1 - index / n);

  return (
    <motion.div className={s.strip} data-first={index === 0 || undefined} style={{ rotateY }}>
      <div className={s.stripFace}>
        <div className={s.stripContent} style={{ left: `calc(var(--strip-w) * ${-index} + var(--seam))` }}>
          {front(frontCols)}
        </div>
        <motion.div className={`${s.stripShade} ${s.fromLeft}`} style={{ opacity: fShadeL }} />
        <motion.div className={`${s.stripShade} ${s.fromRight}`} style={{ opacity: fShadeR }} />
        <motion.div className={`${s.stripSheen} ${s.fromLeft}`} style={{ opacity: fSheenL }} />
        <motion.div className={`${s.stripSheen} ${s.fromRight}`} style={{ opacity: fSheenR }} />
      </div>
      <div className={`${s.stripFace} ${s.stripBack}`}>
        <div className={s.stripContent} style={{ left: `calc(var(--strip-w) * ${index + 1} - var(--page-w) + var(--seam))` }}>
          {back(backCols)}
        </div>
        <motion.div className={`${s.stripShade} ${s.fromLeft}`} style={{ opacity: bShadeL }} />
        <motion.div className={`${s.stripShade} ${s.fromRight}`} style={{ opacity: bShadeR }} />
        <motion.div className={`${s.stripSheen} ${s.fromLeft}`} style={{ opacity: bSheenL }} />
        <motion.div className={`${s.stripSheen} ${s.fromRight}`} style={{ opacity: bSheenR }} />
      </div>
      {index < n - 1 ? (
        <Strip index={index + 1} progress={progress} lighting={lighting} dir={dir} shape={shape} front={front} back={back} />
      ) : null}
    </motion.div>
  );
}
