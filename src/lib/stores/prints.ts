import { createStore } from "./create-store";
import type { Orientation } from "../album-types";

export type Print = { id: string; src: string; orientation: Orientation; printedAt: number };

const store = createStore<Print[]>([]);

function release(src: string) {
  if (src.startsWith("blob:")) URL.revokeObjectURL(src);
}

export function addPrints(list: Omit<Print, "printedAt">[]) {
  const printedAt = Date.now();
  const incoming = new Map(list.map((p) => [p.id, p]));
  const prints = store.get();
  for (const p of prints) {
    const next = incoming.get(p.id);
    if (next && next.src !== p.src) release(p.src);
  }
  const kept = prints.map((p) => (incoming.has(p.id) ? { ...p, ...incoming.get(p.id)! } : p));
  const known = new Set(prints.map((p) => p.id));
  store.set([...kept, ...list.filter((p) => !known.has(p.id)).map((p) => ({ ...p, printedAt }))]);
}

export function clearPrints() {
  store.get().forEach((p) => release(p.src));
  store.set([]);
}

export const usePrints = store.useValue;
export const getPrints = store.get;
export const subscribePrints = store.subscribe;
