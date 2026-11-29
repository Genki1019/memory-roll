"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { createPortal } from "react-dom";
import { fade, spring } from "@/lib/motion-tokens";
import { useModal } from "@/lib/use-modal";
import s from "./shelf-sheet.module.css";

type Props = { open: boolean; onClose: () => void; label: string; closeLabel: string; placement: "center" | "floor"; children: React.ReactNode };

const enter = {
  center: { initial: { y: 40, rotate: -3, scale: 0.92, opacity: 0 }, animate: { y: 0, rotate: -0.5, scale: 1, opacity: 1 }, exit: { y: 30, rotate: -2, scale: 0.95, opacity: 0 } },
  floor: { initial: { y: 60, opacity: 0 }, animate: { y: 0, opacity: 1 }, exit: { y: 40, opacity: 0 } },
};

export function ShelfSheet({ open, onClose, label, closeLabel, placement, children }: Props) {
  const reduce = useReducedMotion() ?? false;
  useModal(open, onClose);
  const motionOf = reduce ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } } : enter[placement];

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          key="scrim"
          className={s.scrim}
          data-placement={placement}
          onClick={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : fade.layer }}
        >
          <motion.div
            className={s.holder}
            data-placement={placement}
            role="dialog"
            aria-modal
            aria-label={label}
            onClick={(e) => e.stopPropagation()}
            {...motionOf}
            transition={reduce ? { duration: 0 } : spring.cameraLift}
          >
            {children}
            <button type="button" className={s.close} onClick={onClose}>
              {closeLabel}
            </button>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
