import { type MotionValue } from "motion/react";
import { useRef } from "react";
import { flip as flipTokens, type FlipShape } from "@/lib/motion-tokens";
import { progressForEdge } from "./flip-math";

type Drag = { id: number; x0: number; y0: number; lastX: number; lastT: number; vx: number; started: boolean; dir: 1 | -1 };
export type Flip = { leaf: number; dir: 1 | -1 };

type Swipe = {
  enabled: boolean;
  locked: boolean;
  reduce: boolean;
  current: number;
  progress: MotionValue<number>;
  shape: FlipShape;
  isBusy: () => boolean;
  pageW: () => number;
  canTurn: (dir: 1 | -1) => boolean;
  turn: (dir: 1 | -1) => void;
  startFlip: (dir: 1 | -1) => Flip;
  settle: (f: Flip, commit: boolean, velocity: number) => void;
  onTap?: (e: React.PointerEvent) => void;
};

export function useSwipeTurn({ enabled, locked, reduce, current, progress, shape, isBusy, pageW, canTurn, turn, startFlip, settle, onTap }: Swipe) {
  const drag = useRef<Drag | null>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    if (!enabled || isBusy() || drag.current || locked) return;
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, lastX: e.clientX, lastT: e.timeStamp, vx: 0, started: false, dir: 1 };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (locked && !d.started) {
      drag.current = null;
      return;
    }
    const dx = e.clientX - d.x0;
    const dt = Math.max(e.timeStamp - d.lastT, 1);
    d.vx = d.vx * 0.6 + ((e.clientX - d.lastX) / dt) * 0.4;
    d.lastX = e.clientX;
    d.lastT = e.timeStamp;

    if (!d.started) {
      if (Math.abs(dx) < flipTokens.tapSlopPx || Math.abs(dx) < Math.abs(e.clientY - d.y0)) return;
      const dir: 1 | -1 = dx < 0 ? 1 : -1;
      if (!canTurn(dir)) return;
      if (reduce) {
        drag.current = null;
        turn(dir);
        return;
      }
      d.started = true;
      d.dir = dir;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      startFlip(dir);
    }

    const w = pageW();
    const start = d.dir === -1 ? -w : w;
    const edge = Math.min(Math.max((start + dx) / w, -1), 1);
    progress.set(progressForEdge(edge, d.dir, shape));
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;

    if (!d.started) {
      const moved = Math.hypot(e.clientX - d.x0, e.clientY - d.y0);
      if (moved > flipTokens.tapSlopPx || e.type === "pointercancel") return;
      onTap?.(e);
      return;
    }

    const f: Flip = { leaf: d.dir === 1 ? current : current - 1, dir: d.dir };
    const p = progress.get();
    const pv = (-d.vx / (pageW() * Math.PI)) * 1000;
    const fling = Math.abs(d.vx) > flipTokens.flingVelocity * 0.6;
    const commit = f.dir === 1 ? (fling ? d.vx < 0 : p > 0.5) : fling ? d.vx > 0 : p < 0.5;
    settle(f, commit, pv);
  };

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp };
}
