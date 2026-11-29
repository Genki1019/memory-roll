"use client";

import { Cheki } from "@/components/album/Cheki";
import { DividerCard } from "@/components/album/DividerCard";
import type { FaceOptions, FaceRef } from "@/components/album/FlipBook";
import { PageFace } from "@/components/album/PageFace";
import album from "@/components/album/album.module.css";
import { POCKETS_PER_PAGE, type Divider, type Photo } from "@/lib/album-types";
import type { AlbumEntry } from "@/lib/stores/arrange";
import type { Print } from "@/lib/stores/prints";
import { SortableItem } from "./TrayItems";
import s from "./print-tray.module.css";

type Props = FaceOptions & {
  faceRef: FaceRef;
  side: "left" | "right";
  albumEntries: AlbumEntry[];
  pageCount: number;
  chapters: Map<string, number>;
  tones: Record<string, Divider["tone"]>;
  printById: Map<string, Print>;
};

const toPhoto = (p: Print): Photo => ({
  kind: "photo",
  id: p.id,
  src: p.src,
  orientation: p.orientation,
  takenAt: "",
  tilt: 0,
});

const toDivider = (
  id: string,
  chapter: number,
  tone?: Divider["tone"],
): Divider => ({
  kind: "divider",
  id,
  label: `CHAPTER ${String(chapter).padStart(2, "0")}`,
  title: "",
  tone,
  tilt: 0,
});

export function TrayPageFace({
  faceRef,
  side,
  interactive,
  columns = [true, true],
  albumEntries,
  pageCount,
  chapters,
  tones,
  printById,
}: Props) {
  if (faceRef === "blank" || faceRef >= pageCount)
    return <PageFace page={undefined} side={side} lining="blank" />;
  if (faceRef < 0)
    return <PageFace page={undefined} side={side} lining="front" />;

  const renderEntry = (e: AlbumEntry) => {
    const print = printById.get(e.id);
    const content =
      e.kind === "section" ? (
        <DividerCard
          divider={toDivider(e.id, chapters.get(e.id) ?? 0, tones[e.id])}
        />
      ) : print ? (
        <Cheki photo={toPhoto(print)} interactive={false} />
      ) : null;
    if (!interactive) return content;
    const label =
      e.kind === "section"
        ? `チャプター${chapters.get(e.id)}の区切り`
        : "チェキ";
    return (
      <SortableItem id={e.id} label={label} className={s.pocketItem}>
        {content}
      </SortableItem>
    );
  };

  const start = faceRef * POCKETS_PER_PAGE;
  return (
    <div
      className={`${album.page} ${side === "left" ? album.left : album.right}`}
    >
      <div className={album.pockets}>
        {Array.from({ length: POCKETS_PER_PAGE }, (_, k) => {
          const e = albumEntries[start + k];
          return (
            <div key={e?.id ?? `empty-${start + k}`} className={album.pocket}>
              {e && columns[k % 2] ? renderEntry(e) : null}
              <div className={album.pocketFilm} aria-hidden />
            </div>
          );
        })}
      </div>
    </div>
  );
}
