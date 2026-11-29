"use client";

import { motion, useAnimate, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Notebook } from "@/components/account/Notebook";
import { fade, openBook, coverFlip } from "@/lib/motion-tokens";
import { useModal } from "@/lib/use-modal";
import s from "./address-book.module.css";

type Phase = "opening" | "open" | "closing";
type ObjectSize = { width: number; height: number };
type Box = ObjectSize & { left: number; top: number };
type Placement = Box & { rotate: number };

const OBJECT_TIER = 0.6;
const ORIGIN_X = 0.3;

function placementOf(el: HTMLElement): Placement {
  const tilt = el.style.rotate;
  const rotate = parseFloat(getComputedStyle(el).rotate) || 0;
  el.style.rotate = "0deg";
  const r = el.getBoundingClientRect();
  el.style.rotate = tilt;
  return { left: r.left, top: r.top, width: r.width, height: r.height, rotate };
}

function targetBox(): Box {
  const width = Math.min(window.innerWidth - 32, 440);
  const height = Math.min(window.innerHeight * 0.8, 640);
  return { left: (window.innerWidth - width) / 2, top: (window.innerHeight - height) / 2 - 24, width, height };
}

function CoverFace({ object, to }: { object: ObjectSize; to: Box }) {
  const style = {
    width: object.width,
    height: object.height,
    transform: `scale(${to.width / object.width}, ${to.height / object.height})`,
    "--tier-h": `${object.height / OBJECT_TIER}px`,
  } as React.CSSProperties;
  return (
    <span className={s.coverFace}>
      <span className={s.coverScale} style={style}>
        <CoverFaceInline />
      </span>
    </span>
  );
}

function OpenBook({ from, object, onClosed, isClosing }: { from: Placement; object: ObjectSize; onClosed: () => void; isClosing: boolean }) {
  const reduce = useReducedMotion() ?? false;
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [isOpened, setOpened] = useState(false);
  const [to] = useState(targetBox);
  const [start] = useState(() => ({
    x: from.left + from.width * ORIGIN_X - (to.left + to.width * ORIGIN_X),
    y: from.top + from.height - (to.top + to.height),
    scaleX: from.width / to.width,
    scaleY: from.height / to.height,
    rotate: from.rotate,
  }));
  const phase: Phase = isClosing ? "closing" : isOpened ? "open" : "opening";
  const bookVars = { "--tier-h": `${to.height / OBJECT_TIER}px` } as React.CSSProperties;

  useLayoutEffect(() => {
    let cancelled = false;
    void (async () => {
      if (reduce) return setOpened(true);
      await animate("[data-layer=book]", { x: [start.x, 0], y: [start.y, 0], scaleX: [start.scaleX, 1], scaleY: [start.scaleY, 1], rotate: [start.rotate, 0] }, openBook.fly);
      if (cancelled) return;
      await animate("[data-layer=cover]", { rotateY: [0, -180] }, { duration: coverFlip.halfSec, ease: coverFlip.easeIn });
      if (cancelled) return;
      await animate("[data-layer=cover]", { zIndex: 0 }, { duration: 0 });
      await animate("[data-layer=cover]", { rotateY: [-180, -360] }, { duration: coverFlip.halfSec, ease: coverFlip.easeOut });
      if (!cancelled) setOpened(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [animate, reduce, start]);

  useEffect(() => {
    if (!isClosing) return;
    void (async () => {
      if (!reduce) {
        await animate("[data-layer=cover]", { rotateY: [-360, -180] }, { duration: coverFlip.halfSec, ease: coverFlip.easeIn });
        await animate("[data-layer=cover]", { zIndex: 4 }, { duration: 0 });
        await animate("[data-layer=cover]", { rotateY: [-180, 0] }, { duration: coverFlip.halfSec, ease: coverFlip.easeOut });
        await animate("[data-layer=book]", { x: start.x, y: start.y, scaleX: start.scaleX, scaleY: start.scaleY, rotate: start.rotate }, openBook.fly);
      }
      onClosed();
    })();
  }, [isClosing, animate, reduce, start, onClosed]);

  return (
    <div ref={scope} className={s.stage} inert={phase !== "open"}>
      <motion.div
        className={s.book}
        data-layer="book"
        style={{ left: to.left, top: to.top, width: to.width, height: to.height, transformOrigin: `${ORIGIN_X * 100}% 100%`, ...bookVars }}
        initial={reduce ? { opacity: 0 } : { x: start.x, y: start.y, scaleX: start.scaleX, scaleY: start.scaleY, rotate: start.rotate }}
        animate={reduce ? { opacity: phase === "closing" ? 0 : 1 } : undefined}
        transition={{ duration: reduce ? fade.short : 0 }}
      >
        <span className={s.board} aria-hidden />
        <div className={s.inside} role="dialog" aria-modal aria-label="アドレス帳">
          <Notebook />
        </div>
        {reduce ? null : (
          <motion.div className={s.coverLayer} data-layer="cover" style={{ transformOrigin: "0% 50%", transformPerspective: 1600, transformStyle: "preserve-3d" }}>
            <CoverFace object={object} to={to} />
            <span className={s.coverBack} aria-hidden />
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

export function AddressBook() {
  const objectRef = useRef<HTMLButtonElement>(null);
  const [from, setFrom] = useState<Placement | null>(null);
  const [object, setObject] = useState<ObjectSize>({ width: 1, height: 1 });
  const [isClosing, setClosing] = useState(false);

  const open = () => {
    const el = objectRef.current;
    if (!el || from) return;
    const rect = placementOf(el);
    setClosing(false);
    setObject({ width: el.offsetWidth, height: el.offsetHeight });
    setFrom(rect);
  };
  const close = useCallback(() => setClosing(true), []);
  const closed = useCallback(() => {
    setFrom(null);
    objectRef.current?.focus({ preventScroll: true });
  }, []);

  useModal(from !== null, close);

  return (
    <>
      <button
        ref={objectRef}
        type="button"
        className={s.object}
        style={{ visibility: from ? "hidden" : undefined }}
        onClick={open}
        aria-label="アドレス帳（グループと名前の設定）"
        aria-expanded={from !== null}
      >
        <CoverFaceInline />
      </button>
      {from
        ? createPortal(
            <>
              <motion.div
                className={s.scrim}
                onClick={close}
                initial={{ opacity: 0 }}
                animate={{ opacity: isClosing ? 0 : 1 }}
                transition={{ duration: fade.backdropIn }}
              />
              <OpenBook from={from} object={object} onClosed={closed} isClosing={isClosing} />
              <motion.button
                type="button"
                className={s.close}
                onClick={close}
                initial={{ opacity: 0 }}
                animate={{ opacity: isClosing ? 0 : 1 }}
                transition={{ duration: fade.short, delay: isClosing ? 0 : fade.hintIn }}
              >
                とじる
              </motion.button>
            </>,
            document.body,
          )
        : null}
    </>
  );
}

function CoverFaceInline() {
  return (
    <span className={s.cover}>
      <span className={s.spine} aria-hidden />
      <span className={s.label}>ADDRESS</span>
    </span>
  );
}
