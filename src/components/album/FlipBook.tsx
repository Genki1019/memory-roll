"use client";

import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { flip as flipTokens, spring } from "@/lib/motion-tokens";
import { FlipLeaf } from "./FlipLeaf";
import { edgeProjection } from "./flip-math";
import { useSwipeTurn, type Flip } from "./use-swipe-turn";
import album from "./album.module.css";
import s from "./flip-book.module.css";

export type FaceRef = number | "blank";
export type FaceOptions = { interactive: boolean; columns?: readonly [boolean, boolean] };
export type FlipBookHandle = { turn: (dir: 1 | -1) => void };


type Props = {
  ref?: Ref<FlipBookHandle>;
  single: boolean;
  pageCount: number;
  anchor: number;
  onAnchorChange: (anchor: number) => void;
  renderFace: (ref: FaceRef, side: "left" | "right", options: FaceOptions) => ReactNode;
  locked?: boolean;
  swipe?: boolean;
  onTap?: (e: React.PointerEvent) => void;
};

export function bookPosition(single: boolean, anchor: number, pageCount: number) {
  return single
    ? { current: anchor, last: pageCount - 1 }
    : { current: Math.ceil(anchor / 2), last: Math.ceil(pageCount / 2) };
}

function layout(single: boolean, anchor: number, flip: Flip | null) {
  if (single) {
    if (!flip) return { left: "blank" as const, right: anchor, front: null, back: null };
    return { left: "blank" as const, right: flip.dir === 1 ? anchor + 1 : anchor, front: flip.leaf, back: "blank" as const };
  }
  const spread = Math.ceil(anchor / 2);
  if (!flip) return { left: spread * 2 - 1, right: spread * 2, front: null, back: null };
  return { left: flip.leaf * 2 - 1, right: flip.leaf * 2 + 2, front: flip.leaf * 2, back: flip.leaf * 2 + 1 };
}

const CORNERS = [
  { dir: 1, corner: "next", side: "cornerRight", label: "次のページ" },
  { dir: -1, corner: "prev", side: "cornerLeft", label: "前のページ" },
] as const;

export function FlipBook({ ref, single, pageCount, anchor, onAnchorChange, renderFace, locked = false, swipe = true, onTap }: Props) {
  const reduce = useReducedMotion();
  const [flip, setFlip] = useState<Flip | null>(null);
  const progress = useMotionValue(0);
  const bookRef = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  const { current, last } = bookPosition(single, anchor, pageCount);

  const shape = flipTokens.shape[single ? "single" : "spread"];
  const flipDir = useRef<1 | -1>(1);
  const shapeRef = useRef<typeof shape>(shape);
  useLayoutEffect(() => {
    shapeRef.current = shape;
  }, [shape]);
  const edgeX = useTransform(progress, (p) => edgeProjection(p, flipDir.current, shapeRef.current));
  const rightCastOpacity = useTransform(edgeX, (e) => (e > 0 ? (1 - e) * 0.9 : 0));
  const leftCastOpacity = useTransform(edgeX, (e) => (e < 0 ? (1 + e) * 0.6 : 0));
  const rightCast = useTransform(edgeX, (e) => `translateX(calc(var(--page-w) * ${Math.max(e, 0)}))`);
  const leftCast = useTransform(edgeX, (e) => `translateX(calc(var(--page-w) * ${Math.min(e, 0)}))`);

  const pageW = () => bookRef.current?.querySelector<HTMLElement>("[data-right]")?.offsetWidth ?? 180;

  const anchorRef = useRef(anchor);
  useLayoutEffect(() => {
    anchorRef.current = anchor;
  }, [anchor]);
  const commitTurn = useCallback(
    (dir: 1 | -1) => {
      const a = anchorRef.current;
      onAnchorChange(single ? a + dir : (Math.ceil(a / 2) + dir) * 2);
    },
    [single, onAnchorChange],
  );

  useEffect(() => {
    if (current > last) onAnchorChange(single ? last : last * 2);
  }, [single, current, last, onAnchorChange]);

  const settle = useCallback(
    (f: Flip, commit: boolean, velocity = 0) => {
      busy.current = true;
      const target = f.dir === 1 ? (commit ? 1 : 0) : commit ? 0 : 1;
      animate(progress, target, {
        ...(commit ? spring.pageSettle : spring.pageReturn),
        velocity,
        restDelta: 0.002,
        onComplete: () => {
          if (commit) commitTurn(f.dir);
          setFlip(null);
          busy.current = false;
        },
      });
    },
    [progress, commitTurn],
  );

  const canTurn = useCallback((dir: 1 | -1) => (dir === 1 ? current < last : current > 0), [current, last]);

  const startFlip = useCallback(
    (dir: 1 | -1) => {
      const f: Flip = { leaf: dir === 1 ? current : current - 1, dir };
      flipDir.current = dir;
      progress.set(dir === 1 ? 0 : 1);
      setFlip(f);
      return f;
    },
    [current, progress],
  );

  const turn = useCallback(
    (dir: 1 | -1) => {
      if (busy.current || flip || !canTurn(dir)) return;
      if (reduce) {
        commitTurn(dir);
        return;
      }
      settle(startFlip(dir), true, dir * 0.8);
    },
    [flip, canTurn, reduce, commitTurn, settle, startFlip],
  );

  useImperativeHandle(ref, () => ({ turn }), [turn]);

  useEffect(() => {
    if (locked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") turn(1);
      if (e.key === "ArrowLeft") turn(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [turn, locked]);

  const swipeHandlers = useSwipeTurn({
    enabled: swipe,
    locked,
    reduce: !!reduce,
    current,
    progress,
    shape,
    isBusy: () => busy.current || flip !== null,
    pageW,
    canTurn,
    turn,
    startFlip,
    settle,
    onTap,
  });

  const view = layout(single, anchor, flip);
  const landing = flip ? current + flip.dir : current;
  const slotKey = (key: string) => (reduce ? `${key}${anchor}` : key);
  const slotMotion = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: flipTokens.slotFade },
  };

  return (
    <div
      ref={bookRef}
      className={album.book}
      data-album-book
      {...swipeHandlers}
    >
      <div className={album.cover} data-book-board aria-hidden />
      <div className={album.spread} data-spread>
        <AnimatePresence initial={false} mode="popLayout">
          {view.left !== null ? (
            <motion.div key={slotKey("left")} className={album.slot} data-left {...slotMotion}>
              {renderFace(view.left, "left", { interactive: !flip })}
              {flip ? <motion.div className={`${s.cast} ${s.castLeft}`} style={{ opacity: leftCastOpacity, transform: leftCast }} /> : null}
            </motion.div>
          ) : null}
          <motion.div key={slotKey("right")} className={album.slot} data-right {...slotMotion}>
            {renderFace(view.right, "right", { interactive: !flip })}
            {flip ? <motion.div className={`${s.cast} ${s.castRight}`} style={{ opacity: rightCastOpacity, transform: rightCast }} /> : null}
          </motion.div>
        </AnimatePresence>

        {flip && view.front !== null && view.back !== null ? (
          <FlipLeaf
            progress={progress}
            dir={flip.dir}
            shape={shape}
            front={(columns) => renderFace(view.front, "right", { interactive: false, columns })}
            back={(columns) => renderFace(view.back, "left", { interactive: false, columns })}
          />
        ) : null}

        <div className={album.gutter} aria-hidden />
      </div>

      {CORNERS.map(({ dir, corner, side, label }) => (
        <button
          key={corner}
          type="button"
          className={`${s.corner} ${s[side]}`}
          data-corner={corner}
          aria-label={label}
          disabled={dir === 1 ? landing >= last : landing <= 0}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => turn(dir)}
        />
      ))}
    </div>
  );
}
