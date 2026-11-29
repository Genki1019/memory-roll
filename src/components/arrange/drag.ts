import { closestCenter, pointerWithin, type CollisionDetection } from "@dnd-kit/core";

export const ALBUM = "album";
export const TRAY = "tray";
export const NEW_SECTION = "new-section";

export const noShift = () => null;

export const collide: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  const items = hits.filter((h) => h.id !== ALBUM && h.id !== TRAY);
  if (items.length) return items;
  if (hits.length) return hits;
  return closestCenter(args);
};

export function pointerOf(e: Event | null) {
  if (!e) return null;
  if ("touches" in e) {
    const t = (e as TouchEvent).touches[0] ?? (e as TouchEvent).changedTouches[0];
    return t ? { x: t.clientX, y: t.clientY } : null;
  }
  return { x: (e as MouseEvent).clientX, y: (e as MouseEvent).clientY };
}
