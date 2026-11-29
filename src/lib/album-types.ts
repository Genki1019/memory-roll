import type { Tone } from "./limits";
import type { SavedAlbum } from "./saved-album";

export type Orientation = "portrait" | "landscape";

export type Photo = {
  kind: "photo";
  id: string;
  src: string;
  orientation: Orientation;
  takenAt: string;
  note?: string;
  tilt: number;
};

export type Divider = {
  kind: "divider";
  id: string;
  label: string;
  title: string;
  period?: string;
  tone?: Tone;
  tilt: number;
};

export type PocketItem = Photo | Divider;

export type Page = {
  id: string;
  items: PocketItem[];
  margin?: string;
};

export const POCKETS_PER_PAGE = 4;

type AlbumContent = { pages: Page[]; title: string; opening: string; closing: string };

export type ShelfAlbum = {
  id: string;
  title: string;
  period: string;
  tone: Tone;
  audience: "group" | "people";
  from?: string;
  content?: AlbumContent;
  source?: SavedAlbum;
};
