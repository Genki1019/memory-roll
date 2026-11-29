import { createStore } from "./create-store";
import { WORD_LIMITS, type Tone } from "../limits";

export type WordTarget = { kind: "note" | "title" | "subtitle"; id: string } | { kind: "albumTitle" | "opening" | "closing" };

export { WORD_LIMITS };

export type SendTo = { groupId: string | null; audience: "group" | "people"; to: string[] };

export type Words = {
  notes: Record<string, string>;
  albumTitle: string;
  opening: string;
  closing: string;
  albumTone: Tone | null;
  tones: Record<string, Tone>;
  editingId: string | null;
  send: SendTo;
};

const initial: Words = { notes: {}, albumTitle: "", opening: "", closing: "", albumTone: null, tones: {}, editingId: null, send: { groupId: null, audience: "group", to: [] } };

const store = createStore<Words>(initial);
const set = store.set;

export const subtitleKey = (id: string) => `sub:${id}`;
const keyOf = (target: { kind: string; id: string }) => (target.kind === "subtitle" ? subtitleKey(target.id) : target.id);

export function readWord(w: Words, target: WordTarget) {
  return "id" in target ? (w.notes[keyOf(target)] ?? "") : w[target.kind];
}

export function writeWord(target: WordTarget, text: string) {
  const value = text.trim().slice(0, WORD_LIMITS[target.kind]);
  const words = store.get();
  set("id" in target ? { ...words, notes: { ...words.notes, [keyOf(target)]: value } } : { ...words, [target.kind]: value });
}

export function setAlbumTone(tone: Tone) {
  set({ ...store.get(), albumTone: tone });
}

export function setSectionTone(id: string, tone: Tone) {
  const words = store.get();
  set({ ...words, tones: { ...words.tones, [id]: tone } });
}

export function setSendTo(send: SendTo) {
  set({ ...store.get(), send });
}

export const blankWords = initial;

export function replaceWords(next: Words) {
  set(next);
}

export function clearWords() {
  set(initial);
}

export const useWords = store.useValue;
export const getWords = store.get;
export const subscribeWords = store.subscribe;
