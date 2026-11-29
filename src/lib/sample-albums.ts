import type { Tone } from "./limits";
import { POCKETS_PER_PAGE, type Divider, type Page, type Photo, type ShelfAlbum } from "./album-types";
import { toPages, type AlbumDraft } from "./saved-album";

const landscape = new Set([3, 7, 10, 14, 19, 22]);

const notes = [
  "はじめての遠出。風が強かった～",
  "この日の夕焼け、忘れない",
  "髙﨑さんに撮ってもらった",
  undefined,
  "ふたりで寝坊した朝",
  "海まで歩いた",
  undefined,
];

const photo = (n: number): Photo => ({
  kind: "photo",
  id: `ph-${n}`,
  src: `/dummy/p${n}.jpg`,
  orientation: landscape.has(n) ? "landscape" : "portrait",
  takenAt: "",
  note: notes[n % notes.length],
  tilt: [-1.2, 0.8, -0.4, 1.1, -0.9, 0.5, -0.6][n % 7],
});

const dividers: Record<number, Divider> = {
  1: { kind: "divider", id: "dv-1", label: "CHAPTER 01", title: "はじまりの春", period: "2026.3 — 5", tilt: -0.6 },
  13: { kind: "divider", id: "dv-2", label: "CHAPTER 02", title: "夏、海へ", period: "2026.7 — 8", tilt: 0.7 },
};

export const samplePages: Page[] = Array.from({ length: 6 }, (_, i) => ({
  id: `pg-${i}`,
  items: Array.from({ length: POCKETS_PER_PAGE }, (_, k) => {
    const n = i * POCKETS_PER_PAGE + k + 1;
    return dividers[n] ?? photo(n);
  }),
}));

export const samplePhotos: Photo[] = samplePages.flatMap((p) => p.items.filter((it): it is Photo => it.kind === "photo"));

type Chapter = { title: string; subtitle: string; from: number; to: number };

const srcById = new Map(samplePhotos.map((p) => [p.id, p.src]));

function sample(id: string, title: string, period: string, tone: Tone, opening: string, closing: string, chapters: Chapter[]): ShelfAlbum {
  const items: AlbumDraft["items"] = chapters.flatMap((c, i) => [
    { kind: "divider" as const, id: `${id}-dv-${i}`, title: c.title, subtitle: c.subtitle },
    ...samplePhotos.slice(c.from, c.to).map((p) => ({ kind: "photo" as const, id: p.id, orientation: p.orientation, note: p.note ?? "" })),
  ]);
  return {
    id,
    title,
    period,
    tone,
    audience: "group",
    content: { pages: toPages(items, (pid) => srcById.get(pid) ?? ""), title, opening, closing },
  };
}

const all: ShelfAlbum[] = [
  sample("al-4", "はじめての一冊", "2026.10", 1, "はじめて一緒に撮った写真たち。", "また次のページを、いっしょに。", [
    { title: "はじまりの春", subtitle: "2026.3 — 5", from: 0, to: 11 },
    { title: "夏、海へ", subtitle: "2026.7 — 8", from: 11, to: 22 },
  ]),
  sample("al-3", "夏、海へ", "2026.08", 2, "暑かったね。", "来年もまた行こう。", [{ title: "海の日", subtitle: "2026.8", from: 10, to: 22 }]),
  sample("al-2", "日々のこと", "2026.05", 3, "", "なんでもない日も、ちゃんと残しておく。", [
    { title: "いつもの道", subtitle: "", from: 0, to: 8 },
    { title: "休みの日", subtitle: "", from: 8, to: 16 },
  ]),
  sample("al-1", "旅の記録", "2026.03", 4, "はじめての遠出。", "", [{ title: "春の旅", subtitle: "2026.3", from: 0, to: 9 }]),
];

export const sampleAlbums: ShelfAlbum[] = process.env.NODE_ENV === "production" ? [] : all;
