import { useEffect, useRef, useState } from "react";
import { dragScroll, flip, refuse } from "@/lib/motion-tokens";

const HOLD_MS = 450;

export type Drag<T> = { item: T; x: number; y: number; width: number; height: number; isOverBasket: boolean };

const BASKET_PAD = 24;

function hitBasket(x: number, y: number, mark: boolean) {
  const basket = document.querySelector<HTMLElement>("[data-trash-basket]");
  if (!basket) return false;
  const r = basket.getBoundingClientRect();
  const isOver = x >= r.left - BASKET_PAD && x <= r.right + BASKET_PAD && y >= r.top - BASKET_PAD && y <= r.bottom + BASKET_PAD;
  basket.toggleAttribute("data-hot", mark && isOver);
  return isOver;
}

function scrollStepAt(y: number) {
  const { edgePx, maxPxPerFrame } = dragScroll;
  if (y < edgePx) return -maxPxPerFrame * (1 - y / edgePx);
  const fromBottom = window.innerHeight - y;
  if (fromBottom < edgePx) return maxPxPerFrame * (1 - fromBottom / edgePx);
  return 0;
}

function blockContextMenuUntilRelease() {
  const block = (e: Event) => e.preventDefault();
  const release = () => {
    window.removeEventListener("contextmenu", block, true);
    window.removeEventListener("pointerup", release, true);
    window.removeEventListener("pointercancel", release, true);
  };
  window.addEventListener("contextmenu", block, true);
  window.addEventListener("pointerup", release, true);
  window.addEventListener("pointercancel", release, true);
}

export function useDragToTrash<T>(onDrop: (item: T) => void, onLand?: () => void) {
  const [drag, setDrag] = useState<Drag<T> | null>(null);
  const onLandRef = useRef(onLand);
  useEffect(() => {
    onLandRef.current = onLand;
  });
  const hold = useRef<{ timer: number; x: number; y: number } | null>(null);
  const wasDragged = useRef(false);

  const active = drag?.item ?? null;

  useEffect(() => {
    if (active === null) return;
    let pointer: { x: number; y: number } | null = null;
    let frame = 0;
    const follow = (x: number, y: number) => {
      const isOverBasket = hitBasket(x, y, true);
      setDrag((d) => (!d || (d.x === x && d.y === y && d.isOverBasket === isOverBasket) ? d : { ...d, x, y, isOverBasket }));
    };
    const autoScroll = () => {
      frame = requestAnimationFrame(autoScroll);
      if (!pointer) return;
      const step = scrollStepAt(pointer.y);
      if (step === 0) return;
      window.scrollBy(0, step);
      follow(pointer.x, pointer.y);
    };
    frame = requestAnimationFrame(autoScroll);
    const move = (e: PointerEvent) => {
      pointer = { x: e.clientX, y: e.clientY };
      follow(e.clientX, e.clientY);
    };
    const up = (e: PointerEvent) => {
      if (hitBasket(e.clientX, e.clientY, false)) onDrop(active);
      setDrag(null);
      onLandRef.current?.();
    };
    const stopScroll = (e: TouchEvent) => e.preventDefault();
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("touchmove", stopScroll, { passive: false });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("touchmove", stopScroll);
    };
  }, [active, onDrop]);

  const cancelHold = () => {
    if (hold.current) window.clearTimeout(hold.current.timer);
    hold.current = null;
  };

  const bind = (item: T, canDrag: boolean, onRefuse?: () => void) =>
    canDrag || onRefuse
      ? {
          onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
            if (e.button !== 0) return;
            blockContextMenuUntilRelease();
            const el = e.currentTarget;
            const { clientX: x, clientY: y } = e;
            wasDragged.current = false;
            cancelHold();
            hold.current = {
              x,
              y,
              timer: window.setTimeout(() => {
                wasDragged.current = true;
                hold.current = null;
                if (!canDrag) {
                  const d = refuse.shakePx;
                  el.animate({ translate: ["0", `${-d}px 0`, `${d}px 0`, `${-d / 2}px 0`, "0"] }, { duration: refuse.durationMs, easing: "ease-out" });
                  return onRefuse?.();
                }
                navigator.vibrate?.(10);
                setDrag({ item, x, y, width: el.offsetWidth, height: el.offsetHeight, isOverBasket: false });
              }, HOLD_MS),
            };
          },
          onPointerMove: (e: React.PointerEvent) => {
            const h = hold.current;
            if (h && Math.hypot(e.clientX - h.x, e.clientY - h.y) > flip.tapSlopPx) cancelHold();
          },
          onPointerUp: cancelHold,
          onPointerCancel: cancelHold,
          onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
        }
      : {};

  const consumeClick = () => {
    const was = wasDragged.current;
    wasDragged.current = false;
    return was;
  };

  return { drag, bind, consumeClick };
}
