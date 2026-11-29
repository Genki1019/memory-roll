"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { draftFan, fade } from "@/lib/motion-tokens";
import { routes } from "@/lib/routes";
import { discardDraft, openDraft, putBackDraft, useDrafts, type DraftSummary, type StoredDraft } from "@/lib/stores/draft";
import { DragGhost } from "./DragGhost";
import { TrashToast } from "./TrashToast";
import { useDragToTrash } from "./use-drag-to-trash";
import s from "./draft-films.module.css";
import { useModal } from "@/lib/use-modal";
import { copyOf, modeOf } from "@/lib/draft-mode";

const copyOfDraft = (d: DraftSummary) => copyOf(modeOf(d.editingId));
const labelOf = (d: DraftSummary) => d.title || copyOfDraft(d).film;
const resumeLabel = (d: DraftSummary) => `${labelOf(d)}の続きを${copyOfDraft(d).resume}`;

function FilmStack({ draft }: { draft: DraftSummary }) {
  return (
    <>
      {draft.srcs.map((src, i) => (
        <span key={`${src}-${i}`} className={s.cheki} style={{ "--i": i } as React.CSSProperties}>
          <img src={src} alt="" draggable={false} />
        </span>
      ))}
      <span className={s.tag} data-kind={modeOf(draft.editingId).kind}>
        {labelOf(draft)}
      </span>
    </>
  );
}

type Point = { x: number; y: number };

function fanPose(index: number, count: number) {
  const k = index - (count - 1) / 2;
  return { x: k * draftFan.stepPx, y: Math.abs(k) * draftFan.sinkPx, rotate: k * draftFan.angleDeg, scale: draftFan.scale, opacity: 1 };
}

const bundledPose = (from: Point) => ({ x: from.x, y: from.y, rotate: 0, scale: 1, opacity: 0 });

function offsetFromCenter(el: HTMLElement): Point {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2 - window.innerWidth / 2, y: r.top + r.height / 2 - window.innerHeight / 2 };
}

export function DraftFilms() {
  const drafts = useDrafts();
  const router = useRouter();
  const reduce = useReducedMotion() ?? false;
  const [from, setFrom] = useState<Point | null>(null);
  const bundleRef = useRef<HTMLButtonElement>(null);
  const [tossed, setTossed] = useState<{ draft: DraftSummary; record: StoredDraft | null } | null>(null);
  const toss = useCallback((draft: DraftSummary) => {
    void discardDraft(draft.id).then((record) => setTossed({ draft, record }));
  }, []);
  const clearTossed = useCallback(() => setTossed(null), []);
  const close = useCallback(() => setFrom(null), []);
  const { drag, bind, consumeClick } = useDragToTrash<DraftSummary>(toss, close);
  const onShelf = drafts.filter((d) => d.id !== drag?.item.id);
  const isBundle = onShelf.length > 1;
  const isFanOpen = from !== null && drafts.length > 1;
  const isFanned = isFanOpen && !drag;

  useModal(isFanned, close);

  const resume = async (draft: DraftSummary) => {
    if (consumeClick()) return;
    const { step, mode } = await openDraft(draft.id);
    router.push(routes.step(mode, step));
  };

  const hiddenWhileDragged = (d: DraftSummary) => (drag?.item.id === d.id ? "hidden" : undefined);
  const [front] = onShelf;

  return (
    <div className={s.films}>
      {front && !isBundle ? (
        <button type="button" className={s.stack} aria-label={resumeLabel(front)} onClick={() => void resume(front)} {...bind(front, true)}>
          <FilmStack draft={front} />
        </button>
      ) : null}

      {front && isBundle ? (
        <button
          ref={bundleRef}
          type="button"
          className={s.stack}
          style={{ visibility: isFanned ? "hidden" : undefined }}
          aria-label={`作りかけ ${onShelf.length}つ。広げて選ぶ`}
          aria-expanded={isFanned}
          onClick={() => bundleRef.current && setFrom(offsetFromCenter(bundleRef.current))}
        >
          {onShelf.slice(1).map((d, i) => (
            <span key={d.id} className={s.under} style={{ "--n": i + 1 } as React.CSSProperties} />
          ))}
          <FilmStack draft={front} />
          <span className={s.count}>{onShelf.length}</span>
        </button>
      ) : null}

      {typeof document === "undefined"
        ? null
        : createPortal(
            <AnimatePresence>
              {isFanOpen ? (
                <motion.div
                  key="fan"
                  className={s.scrim}
                  data-lifted={drag ? "" : undefined}
                  onClick={close}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduce ? 0 : fade.layer }}
                >
                  <div className={s.fan} role="group" aria-label="作りかけのフィルム" onClick={(e) => e.stopPropagation()}>
                    {drafts.map((d, i) => (
                      <motion.button
                        key={d.id}
                        type="button"
                        className={`${s.stack} ${s.fanned}`}
                        style={{ visibility: hiddenWhileDragged(d) }}
                        aria-label={resumeLabel(d)}
                        initial={bundledPose(from)}
                        animate={drag && drag.item.id !== d.id ? bundledPose(from) : fanPose(i, drafts.length)}
                        exit={bundledPose(from)}
                        transition={reduce ? { duration: 0 } : draftFan.spring}
                        onClick={() => void resume(d)}
                        {...bind(d, true)}
                      >
                        <FilmStack draft={d} />
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )}

      {drag ? (
        <DragGhost drag={drag} className={s.stack}>
          <FilmStack draft={drag.item} />
        </DragGhost>
      ) : null}
      <AnimatePresence>
        {tossed ? (
          <TrashToast
            key={tossed.draft.id}
            message={`「${labelOf(tossed.draft)}」を捨てました`}
            onUndo={async () => tossed.record && putBackDraft(tossed.record)}
            onDone={clearTossed}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
