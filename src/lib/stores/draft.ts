import { useEffect } from "react";
import type { Orientation } from "../album-types";
import { startEditing } from "../edit-album";
import type { SavedAlbum } from "../saved-album";
import type { Step } from "../routes";
import { fetchBlob } from "../fetch-blob";
import { DRAFT_LIMIT } from "../limits";
import { createStore } from "./create-store";
import { getAlbumEntries, setAlbumEntries, subscribeAlbumEntries, type AlbumEntry } from "./arrange";
import { addPrints, clearPrints, getPrints, subscribePrints } from "./prints";
import { blankWords, clearWords, getWords, replaceWords, subscribeWords, type Words } from "./words";
import { copyOf, modeOf, type DraftMode } from "../draft-mode";
import { showNotice } from "./notice";

type StoredPrint = { id: string; orientation: Orientation; blob?: Blob; src?: string };
export type StoredDraft = { id: string; title: string; prints: StoredPrint[]; entries: AlbumEntry[]; words: Words; step: Step; updatedAt: number };
export type DraftSummary = { id: string; title: string; editingId: string | null; tone: number; srcs: string[]; step: Step; updatedAt: number };

const DB_NAME = "memory-roll";
const STORE = "draft";
const CURRENT_KEY = "__current";
const SAVE_DELAY_MS = 400;

let currentId: string | null = null;
let step: Step = "arrange";
let started = false;
let timer: number | undefined;
const titles = new Map<string, string>();
const blobs = new Map<string, Blob>();
let thumbs = new Map<string, string>();
const list = createStore<DraftSummary[]>([]);

function openDb() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function done<T>(req: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function inStore<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => Promise<T>) {
  const db = await openDb();
  try {
    return await fn(db.transaction(STORE, mode).objectStore(STORE));
  } finally {
    db.close();
  }
}

const run = <T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>) => inStore(mode, (s) => done(fn(s)));

const toDraft = (id: string, r: Partial<StoredDraft>) => ({ title: "", updatedAt: 0, ...r, id }) as StoredDraft;
const editKey = (albumId: string) => `ed-${albumId}`;

const isEmpty = () => getPrints().length === 0 && getAlbumEntries().length === 0;

function thumbOf(record: StoredDraft, print: StoredPrint, next: Map<string, string>) {
  if (!print.blob) return print.src ?? "";
  const key = `${record.id}:${print.id}:${print.blob.size}`;
  const src = thumbs.get(key) ?? URL.createObjectURL(print.blob);
  next.set(key, src);
  return src;
}

function replaceThumbs(next: Map<string, string>) {
  for (const [key, src] of thumbs) if (next.get(key) !== src) URL.revokeObjectURL(src);
  thumbs = next;
}

function summaryOf(record: StoredDraft, next: Map<string, string>): DraftSummary {
  const srcs = record.prints.slice(-3).map((p) => thumbOf(record, p, next));
  return { id: record.id, title: record.title, editingId: record.words.editingId, tone: record.words.albumTone ?? 1, srcs, step: record.step, updatedAt: record.updatedAt };
}

async function readAll(): Promise<StoredDraft[]> {
  const [keys, values] = await inStore("readonly", (s) => Promise.all([done(s.getAllKeys()), done(s.getAll())])).catch(() => [[], []] as [IDBValidKey[], unknown[]]);
  return keys.flatMap((key, i) => (key === CURRENT_KEY ? [] : [toDraft(String(key), values[i] as Partial<StoredDraft>)]));
}

async function refreshList() {
  const records = await readAll();
  const next = new Map<string, string>();
  list.set(records.sort((a, b) => b.updatedAt - a.updatedAt).map((r) => summaryOf(r, next)));
  replaceThumbs(next);
}

function forgetUnusedBlobs() {
  const inUse = new Set(getPrints().map((p) => p.src));
  for (const src of blobs.keys()) if (!inUse.has(src)) blobs.delete(src);
}

async function blobOf(src: string) {
  if (!src.startsWith("blob:")) return null;
  const known = blobs.get(src);
  if (known) return known;
  const blob = await fetchBlob(src);
  blobs.set(src, blob);
  return blob;
}

async function save() {
  const id = currentId;
  if (!id || isEmpty()) return;
  forgetUnusedBlobs();
  const prints = await Promise.all(
    getPrints().map(async (p): Promise<StoredPrint> => {
      const blob = await blobOf(p.src);
      return { id: p.id, orientation: p.orientation, ...(blob ? { blob } : { src: p.src }) };
    }),
  );
  const record: StoredDraft = { id, title: titles.get(id) ?? "", prints, entries: getAlbumEntries(), words: getWords(), step, updatedAt: Date.now() };
  await inStore("readwrite", (s) => Promise.all([done(s.put(record, id)), done(s.put(id, CURRENT_KEY))])).catch(() => undefined);
  await refreshList();
}

function scheduleSave() {
  if (!currentId || isEmpty()) return;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void save(), SAVE_DELAY_MS);
}

function start() {
  if (started) return;
  started = true;
  subscribePrints(scheduleSave);
  subscribeAlbumEntries(scheduleSave);
  subscribeWords(scheduleSave);
}

function apply(record: StoredDraft) {
  const prints = record.prints.map((p) => {
    if (!p.blob) return { id: p.id, src: p.src ?? "", orientation: p.orientation };
    const src = URL.createObjectURL(p.blob);
    blobs.set(src, p.blob);
    return { id: p.id, src, orientation: p.orientation };
  });
  currentId = record.id;
  titles.set(record.id, record.title);
  step = record.step;
  clearPrints();
  addPrints(prints);
  setAlbumEntries(record.entries);
  replaceWords({ ...blankWords, ...record.words });
  forgetUnusedBlobs();
}

async function readOne(id: string): Promise<StoredDraft | undefined> {
  const record = await run<Partial<StoredDraft> | undefined>("readonly", (s) => s.get(id)).catch(() => undefined);
  return record ? toDraft(id, record) : undefined;
}

export async function ensureDraftRoom(mode: DraftMode) {
  const id = mode.kind === "edit" ? editKey(mode.albumId) : null;
  const [keys, hasCurrent] = await inStore("readonly", (s) => Promise.all([done(s.count()), done(s.getKey(CURRENT_KEY))])).catch(() => [0, undefined] as const);
  const existing = id ? await run("readonly", (s) => s.getKey(id)).catch(() => undefined) : undefined;
  const drafts = keys - (hasCurrent === undefined ? 0 : 1);
  if (existing !== undefined || drafts < DRAFT_LIMIT) return true;
  showNotice(copyOf(mode).full);
  return false;
}

function startFresh() {
  window.clearTimeout(timer);
  currentId = null;
  step = "arrange";
  clearPrints();
  setAlbumEntries([]);
  clearWords();
}

const newDraftId = () => `dr-${crypto.randomUUID()}`;

export function beginNewDraft() {
  start();
  startFresh();
  currentId = newDraftId();
}

async function beginEditDraft(album: SavedAlbum) {
  start();
  const id = editKey(album.id);
  if (currentId === id) return;
  const record = await readOne(id);
  if (record) return apply(record);
  startFresh();
  startEditing(album);
  currentId = id;
}

export async function openDraft(id: string) {
  start();
  const record = await readOne(id);
  if (record) apply(record);
  return { step, mode: modeOf(getWords().editingId) };
}

async function restoreCurrentDraft() {
  start();
  if (currentId) return;
  if (!isEmpty()) {
    currentId = newDraftId();
    return;
  }
  const id = await run<string | undefined>("readonly", (s) => s.get(CURRENT_KEY)).catch(() => undefined);
  const record = id ? await readOne(id) : undefined;
  if (record && !record.words.editingId) apply(record);
  else currentId = newDraftId();
}

async function restoreNewDraft() {
  if (getWords().editingId !== null) startFresh();
  await restoreCurrentDraft();
}

let pending: { key: string; promise: Promise<void> } | null = null;

function once(key: string, run: () => Promise<void>) {
  if (pending?.key === key) return pending.promise;
  const promise = run().finally(() => {
    if (pending?.promise === promise) pending = null;
  });
  pending = { key, promise };
  return promise;
}

export const ensureNewDraft = () => once("new", restoreNewDraft);
export const ensureEditDraft = (album: SavedAlbum) => once(editKey(album.id), () => beginEditDraft(album));

export function currentDraftTitle() {
  return currentId ? (titles.get(currentId) ?? "") : "";
}

export async function shelveDraft(title: string) {
  if (currentId) titles.set(currentId, title.trim());
  window.clearTimeout(timer);
  await save();
  startFresh();
}

export async function discardDraft(id: string | null = currentId) {
  if (!id) return null;
  const record = (await readOne(id)) ?? null;
  if (id === currentId) startFresh();
  await run("readwrite", (s) => s.delete(id)).catch(() => undefined);
  await refreshList();
  return record;
}

export async function putBackDraft(record: StoredDraft) {
  await run("readwrite", (s) => s.put(record, record.id)).catch(() => undefined);
  await refreshList();
}

export async function discardAllDrafts() {
  startFresh();
  await run("readwrite", (s) => s.clear()).catch(() => undefined);
  list.set([]);
  replaceThumbs(new Map());
}

export function rememberStep(next: Step) {
  if (step === next) return;
  step = next;
  scheduleSave();
}

export function useDrafts() {
  useEffect(() => {
    void refreshList();
  }, []);
  return list.useValue();
}
