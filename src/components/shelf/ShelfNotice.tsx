"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect } from "react";
import { refuse, spring } from "@/lib/motion-tokens";
import { clearNotice, useNotice } from "@/lib/stores/notice";
import s from "./trash-basket.module.css";

export function ShelfNotice() {
  const reduce = useReducedMotion() ?? false;
  const notice = useNotice();

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(clearNotice, refuse.noticeMs);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return (
    <AnimatePresence>
      {notice ? (
        <motion.div
          key={notice.id}
          className={s.notice}
          role="status"
          onClick={clearNotice}
          initial={reduce ? { opacity: 0 } : { y: 40, opacity: 0 }}
          animate={reduce ? { opacity: 1 } : { y: 0, opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { y: 40, opacity: 0 }}
          transition={reduce ? { duration: 0 } : spring.cameraLift}
        >
          {notice.message}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
