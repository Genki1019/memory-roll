import { useEffect, useRef, type RefObject } from "react";
import type { FlipBookHandle } from "@/components/album/FlipBook";
import { arrange } from "@/lib/motion-tokens";
import { pointerOf } from "./drag";

export function useCornerTurn(book: RefObject<FlipBookHandle | null>, zone: RefObject<HTMLDivElement | null>) {
  const hold = useRef<{ dir: 1 | -1 | 0; timer: number | null }>({ dir: 0, timer: null });

  const stop = () => {
    if (hold.current.timer !== null) window.clearTimeout(hold.current.timer);
    hold.current = { dir: 0, timer: null };
  };

  useEffect(() => stop, []);

  const arm = (dir: 1 | -1) => {
    hold.current.timer = window.setTimeout(() => {
      book.current?.turn(dir);
      arm(dir);
    }, arrange.turnHoldMs);
  };

  const track = (activatorEvent: Event | null, delta: { x: number; y: number }) => {
    const start = pointerOf(activatorEvent);
    if (!start) return;
    const x = start.x + delta.x;
    const y = start.y + delta.y;
    const pad = arrange.turnHitPadPx;
    const isOver = (name: string) => {
      const el = zone.current?.querySelector<HTMLElement>(`[data-corner="${name}"]`);
      const r = el?.getBoundingClientRect();
      const hit = !!r && r.width > 0 && x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
      if (el) el.toggleAttribute("data-hover", hit);
      return hit;
    };
    const next = isOver("next");
    const prev = isOver("prev");
    const dir = next ? 1 : prev ? -1 : 0;
    if (dir === hold.current.dir) return;
    stop();
    hold.current.dir = dir;
    if (dir !== 0) arm(dir);
  };

  const release = () => {
    stop();
    zone.current?.querySelectorAll("[data-hover]").forEach((el) => el.removeAttribute("data-hover"));
  };

  return { track, release };
}
