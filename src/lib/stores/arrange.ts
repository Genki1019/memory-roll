import { createStore } from "./create-store";
import { ALBUM_CAPACITY } from "../limits";

export { ALBUM_CAPACITY };

export type AlbumEntry = { kind: "print"; id: string } | { kind: "section"; id: string };

const store = createStore<AlbumEntry[]>([]);

function set(next: AlbumEntry[]) {
  store.set(next.slice(0, ALBUM_CAPACITY));
}

export function setAlbumEntries(next: AlbumEntry[]) {
  set(next);
}

export function addSection() {
  const entries = store.get();
  if (entries.length >= ALBUM_CAPACITY) return;
  set([...entries, { kind: "section", id: `sc-${crypto.randomUUID()}` }]);
}

export function addPrint(id: string) {
  const entries = store.get();
  if (entries.length >= ALBUM_CAPACITY || entries.some((e) => e.id === id)) return;
  set([...entries, { kind: "print", id }]);
}

export const useAlbumEntries = store.useValue;

export function chapterNumbers(list: readonly AlbumEntry[]): Map<string, number> {
  const numbers = new Map<string, number>();
  for (const e of list) if (e.kind === "section") numbers.set(e.id, numbers.size + 1);
  return numbers;
}

export const getAlbumEntries = store.get;
export const subscribeAlbumEntries = store.subscribe;
