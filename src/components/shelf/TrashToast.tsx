"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { spring } from "@/lib/motion-tokens";
import s from "./trash-basket.module.css";

const SHOW_MS = 6000;

export function TrashToast({ message, onUndo, onDone }: { message: string; onUndo: () => Promise<unknown>; onDone: () => void }) {
  const reduce = useReducedMotion() ?? false;
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(onDone, SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  const undo = async () => {
    setBusy(true);
    await onUndo();
    onDone();
  };

  return (
    <motion.div
      className={s.toast}
      role="status"
      initial={reduce ? { opacity: 0 } : { y: 40, opacity: 0 }}
      animate={reduce ? { opacity: 1 } : { y: 0, opacity: 1 }}
      exit={reduce ? { opacity: 0 } : { y: 40, opacity: 0 }}
      transition={reduce ? { duration: 0 } : spring.cameraLift}
    >
      <span>{message}</span>
      <button type="button" className={s.undo} onClick={() => void undo()} disabled={busy}>
        取り消す
      </button>
    </motion.div>
  );
}
