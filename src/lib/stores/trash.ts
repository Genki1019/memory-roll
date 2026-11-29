import type { TrashedAlbum } from "../server/album-storage";
import type { TrashedGroup } from "../server/groups";
import { createStore } from "./create-store";
import { refreshMe } from "./me";
import { reloadSavedAlbums, removeSavedAlbum } from "./saved-albums";
import { api } from "../routes";
import { request } from "../api-client";

export type Trash = { albums: TrashedAlbum[]; groups: TrashedGroup[] };

const store = createStore<Trash>({ albums: [], groups: [] });

export async function reloadTrash() {
  const [a, g] = await Promise.all([request(api.albumsTrash), request(api.groupsTrash)]);
  if (!a?.ok || !g?.ok) return;
  store.set({ albums: await a.json(), groups: await g.json() });
}

export async function throwAway(albumId: string) {
  const res = await request(api.album(albumId), { method: "DELETE" });
  if (!res?.ok) return false;
  removeSavedAlbum(albumId);
  void reloadTrash();
  return true;
}

export async function restoreFromTrash(kind: "album" | "group", id: string) {
  const res = await request(kind === "album" ? api.albumRestore(id) : api.groupRestore(id), { method: "POST" });
  if (!res?.ok) return false;
  await Promise.all([reloadTrash(), reloadSavedAlbums(), kind === "group" ? refreshMe() : null]);
  return true;
}

export const useTrash = store.useValue;
