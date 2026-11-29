import type { ShelfAlbum } from "../album-types";
import { createStore } from "./create-store";
import { toShelfAlbum, type SavedAlbum } from "../saved-album";
import { api } from "../routes";
import { request } from "../api-client";

const store = createStore<ShelfAlbum[]>([]);
let loaded = false;

export function addSavedAlbum(album: ShelfAlbum) {
  store.set([album, ...store.get().filter((a) => a.id !== album.id)]);
}

export function removeSavedAlbum(id: string) {
  store.set(store.get().filter((a) => a.id !== id));
}

export async function fetchSavedAlbum(id: string): Promise<{ album: ShelfAlbum | null; signedOut: boolean }> {
  const known = store.get().find((a) => a.id === id);
  if (known) return { album: known, signedOut: false };
  const res = await request(api.album(id));
  if (!res?.ok) return { album: null, signedOut: res?.status === 401 };
  const album = toShelfAlbum((await res.json()) as SavedAlbum);
  store.set([...store.get().filter((a) => a.id !== id), album]);
  return { album, signedOut: false };
}

export async function loadSavedAlbums() {
  if (loaded) return;
  loaded = true;
  const list = await fetchSavedAlbums();
  if (!list) {
    loaded = false;
    return;
  }
  const albums = store.get();
  const known = new Set(albums.map((a) => a.id));
  store.set([...albums, ...list.filter((a) => !known.has(a.id))]);
}

let inFlight: Promise<ShelfAlbum[] | null> | null = null;

function fetchSavedAlbums() {
  inFlight ??= request(api.albums)
    .then(async (res) => (res?.ok ? ((await res.json()) as SavedAlbum[]).map(toShelfAlbum) : null))
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

export async function reloadSavedAlbums() {
  const list = await fetchSavedAlbums();
  if (!list) return;
  loaded = true;
  store.set(list);
}

export const useSavedAlbums = store.useValue;
