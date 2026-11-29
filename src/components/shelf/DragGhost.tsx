"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { spring } from "@/lib/motion-tokens";
import type { Drag } from "./use-drag-to-trash";
import b from "./shelf-book.module.css";

export function DragGhost<T>({ drag, className, children }: { drag: Drag<T>; className?: string; children: ReactNode }) {
  return (
    <motion.span
      className={b.ghost}
      style={{ left: drag.x - drag.width / 2, top: drag.y - drag.height * 0.4, width: drag.width, height: drag.height }}
      initial={{ scale: 1, rotate: 0 }}
      animate={{ scale: drag.isOverBasket ? 0.7 : 1.08, rotate: drag.isOverBasket ? -18 : -6 }}
      transition={spring.buttonPress}
      aria-hidden
    >
      <div className={className}>{children}</div>
    </motion.span>
  );
}
