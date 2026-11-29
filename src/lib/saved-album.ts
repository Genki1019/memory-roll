import { POCKETS_PER_PAGE, type Orientation, type Page, type PocketItem, type ShelfAlbum } from "./album-types";
import type { Tone } from "./limits";

export type SavedItem =
  | { kind: "photo"; id: string; file: string; orientation: Orientation; note: string }
  | { kind: "divider"; id: string; title: string; subtitle: string; tone?: Tone };

export type SavedAlbum = {
  id: string;
  title: string;
  createdAt: string;
  groupId: string;
  ownerId: string;
  ownerName: string;
  audience: "group" | "people";
  to: string[];
  tone: ShelfAlbum["tone"];
  opening: string;
  closing: string;
  items: SavedItem[];
};

export type AlbumDraft = Omit<SavedAlbum, "id" | "createdAt" | "groupId" | "ownerId" | "ownerName" | "audience" | "to" | "items"> & {
  items: (Omit<Extract<SavedItem, { kind: "photo" }>, "file"> | Extract<SavedItem, { kind: "divider" }>)[];
};

export const SAFE_ID = /^[\w-]{1,80}$/;

const tilts = [-1.2, 0.8, -0.4, 1.1, -0.9, 0.5, -0.6];

type AnyItem = AlbumDraft["items"][number] | SavedItem;

export function toPages(items: AnyItem[], src: (id: string, file?: string) => string): Page[] {
  let chapter = 0;
  const pockets = items.map((it, i) => toPocket(it, i, it.kind === "divider" ? ++chapter : chapter, src));
  return Array.from({ length: Math.ceil(pockets.length / POCKETS_PER_PAGE) }, (_, p) => ({
    id: `pg-${p}`,
    items: pockets.slice(p * POCKETS_PER_PAGE, (p + 1) * POCKETS_PER_PAGE),
  }));
}

function toPocket(
  it: AnyItem,
  i: number,
  chapter: number,
  src: (id: string, file?: string) => string,
): PocketItem {
  const tilt = tilts[i % tilts.length];
  if (it.kind === "divider") {
    return {
      kind: "divider",
      id: it.id,
      label: `CHAPTER ${String(chapter).padStart(2, "0")}`,
      title: it.title,
      period: it.subtitle || undefined,
      tone: it.tone,
      tilt,
    };
  }
  return {
    kind: "photo",
    id: it.id,
    src: src(it.id, "file" in it ? it.file : undefined),
    orientation: it.orientation,
    takenAt: "",
    note: it.note || undefined,
    tilt,
  };
}

export function periodOf(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function photoUrl(albumId: string, file: string) {
  return `/api/albums/${albumId}/photos/${file}`;
}

export function toShelfAlbum(a: SavedAlbum): ShelfAlbum {
  return {
    id: a.id,
    title: a.title,
    period: periodOf(a.createdAt),
    tone: a.tone,
    audience: a.audience,
    from: a.ownerName,
    source: a,
    content: {
      pages: toPages(a.items, (_, file) => photoUrl(a.id, file ?? "")),
      title: a.title,
      opening: a.opening,
      closing: a.closing,
    },
  };
}
