import type { ShelfAlbum } from "../album-types";
import { createStore } from "./create-store";

const store = createStore<ShelfAlbum | null>(null);

export const setOpenedAlbum = (album: ShelfAlbum) => store.set(album);
export const useOpenedAlbum = store.useValue;

let spread = { albumId: "", index: 0 };

export const setOpenedSpread = (albumId: string, index: number) => {
  spread = { albumId, index };
};
export const getOpenedSpread = (albumId: string) => (spread.albumId === albumId ? spread.index : 0);
