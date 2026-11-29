"use client";

import { motion } from "motion/react";
import type { Orientation } from "@/lib/album-types";
import { cropStyle, type Crop } from "@/lib/crop";
import { chekiInsert } from "@/lib/motion-tokens";
import s from "./cheki-insert.module.css";

export type InsertPath = { window: DOMRect; target: { x: number; y: number; width: number } };

const FRAME: Record<Orientation, { top: number; right: number; bottom: number; left: number }> = {
  portrait: { top: 7 / 62, right: 4 / 46, bottom: 17 / 62, left: 4 / 46 },
  landscape: { top: 4 / 46, right: 17 / 62, bottom: 4 / 46, left: 7 / 62 },
};

type Props = { path: InsertPath; direction: "in" | "out"; src: string; crop: Crop; orientation: Orientation; onDone: () => void };

export function ChekiInsert({ path, direction, src, crop, orientation, onDone }: Props) {
  const { window: w, target } = path;
  const f = FRAME[orientation];
  const pad = { top: w.height * f.top, right: w.width * f.right, bottom: w.height * f.bottom, left: w.width * f.left };
  const cardW = w.width + pad.left + pad.right;
  const cardH = w.height + pad.top + pad.bottom;
  const cx = w.left + w.width / 2;
  const cy = w.top + w.height / 2;
  const scale = (target.width * chekiInsert.endScale) / cardW;
  const isIn = direction === "in";
  const total = isIn ? chekiInsert.formSec + chekiInsert.flySec : chekiInsert.flySec;
  const away = { x: target.x - cx, y: target.y - cy, scale, opacity: 0 };
  const here = { x: 0, y: 0, scale: 1, opacity: 1 };
  const frames = isIn ? [here, here, away] : [away, here];
  const times = isIn ? [0, chekiInsert.formSec / total, 1] : [0, 1];
  const paper = isIn ? [0, 1, 1] : [1, 1];
  const track = (k: keyof typeof here) => frames.map((f) => f[k]);

  return (
    <motion.div
      className={s.card}
      style={{ left: w.left - pad.left, top: w.top - pad.top, width: cardW, height: cardH, paddingTop: pad.top, paddingRight: pad.right, paddingBottom: pad.bottom, paddingLeft: pad.left }}
      initial={frames[0]}
      animate={{ x: track("x"), y: track("y"), scale: track("scale"), opacity: track("opacity") }}
      transition={{ duration: total, times, ease: chekiInsert.ease }}
      onAnimationComplete={onDone}
      aria-hidden
    >
      <motion.span className={s.paper} initial={{ opacity: paper[0] }} animate={{ opacity: paper }} transition={{ duration: total, times, ease: chekiInsert.ease }} />
      <span className={s.window}>
        <img src={src} alt="" style={cropStyle(crop)} draggable={false} />
      </span>
    </motion.div>
  );
}
