"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createPortal } from "react-dom";
import { DRAFT_TITLE_LIMIT } from "@/lib/limits";
import { spring } from "@/lib/motion-tokens";
import { routes } from "@/lib/routes";
import {
  currentDraftTitle,
  discardDraft,
  shelveDraft,
} from "@/lib/stores/draft";
import s from "./leave-to-shelf.module.css";
import { useModal } from "@/lib/use-modal";
import { copyOf, useDraftMode } from "@/lib/draft-mode";

type Props = { className: string; empty: boolean };

export function LeaveToShelf({ className, empty }: Props) {
  const reduce = useReducedMotion() ?? false;
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const { leave: copy } = copyOf(useDraftMode());
  useModal(asking, () => !busy && setAsking(false));

  const ask = () => {
    if (empty) return router.push(routes.shelf);
    setTitle(currentDraftTitle());
    setAsking(true);
  };

  const leave = async (keep: boolean) => {
    setBusy(true);
    if (keep) await shelveDraft(title);
    else await discardDraft();
    router.push(routes.shelf);
  };

  return (
    <>
      <button type="button" className={className} onClick={ask}>
        棚へ
      </button>
      {typeof document === "undefined"
        ? null
        : createPortal(
            <AnimatePresence>
              {asking ? (
                <motion.div
                  key="leave"
                  className={s.scrim}
                  onClick={() => !busy && setAsking(false)}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.2 }}
                >
                  <motion.div
                    className={s.dialog}
                    role="alertdialog"
                    aria-modal
                    aria-labelledby="leave-title"
                    onClick={(e) => e.stopPropagation()}
                    initial={
                      reduce ? false : { y: 16, rotate: -1.5, opacity: 0 }
                    }
                    animate={{ y: 0, rotate: -0.4, opacity: 1 }}
                    exit={reduce ? { opacity: 0 } : { y: 12, opacity: 0 }}
                    transition={reduce ? { duration: 0 } : spring.cameraLift}
                  >
                    <p id="leave-title" className={s.title}>
                      {copy.title}
                    </p>
                    <p className={s.text}>{copy.text}</p>
                    <label className={s.field}>
                      <span>フィルムに書くメモ（だれへ・なにを）</span>
                      <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        maxLength={DRAFT_TITLE_LIMIT}
                        placeholder={copy.placeholder}
                        className={s.input}
                      />
                    </label>
                    <div className={s.foot}>
                      <button
                        type="button"
                        className={s.ghost}
                        onClick={() => void leave(false)}
                        disabled={busy}
                      >
                        {copy.discard}
                      </button>
                      <button
                        type="button"
                        className={s.primary}
                        onClick={() => void leave(true)}
                        disabled={busy}
                      >
                        {copy.keep}
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )}
    </>
  );
}
