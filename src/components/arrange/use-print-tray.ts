import { useEffect, useMemo } from "react";
import { POCKETS_PER_PAGE } from "@/lib/album-types";
import { samplePhotos } from "@/lib/sample-albums";
import {
  ALBUM_CAPACITY,
  chapterNumbers,
  useAlbumEntries,
} from "@/lib/stores/arrange";
import { addPrints, usePrints } from "@/lib/stores/prints";
import { NEW_SECTION } from "./drag";

const MAX_PAGES = ALBUM_CAPACITY / POCKETS_PER_PAGE;

export function usePrintTray() {
  const prints = usePrints();
  const entries = useAlbumEntries();
  const printById = useMemo(
    () => new Map(prints.map((p) => [p.id, p])),
    [prints],
  );
  const albumEntries = useMemo(
    () => entries.filter((e) => e.kind === "section" || printById.has(e.id)),
    [entries, printById],
  );
  const placed = useMemo(
    () => new Set(albumEntries.map((e) => e.id)),
    [albumEntries],
  );
  const tray = useMemo(
    () => prints.filter((p) => !placed.has(p.id)),
    [prints, placed],
  );
  const chapters = useMemo(() => chapterNumbers(albumEntries), [albumEntries]);
  const full = albumEntries.length >= ALBUM_CAPACITY;
  const pageCount = Math.min(
    Math.max(Math.ceil(albumEntries.length / POCKETS_PER_PAGE) + 1, 2),
    MAX_PAGES,
  );
  const showStack = !full && !placed.has(NEW_SECTION);

  useEffect(() => {
    if (
      prints.length === 0 &&
      new URLSearchParams(window.location.search).has("seed")
    ) {
      addPrints(
        samplePhotos.map((p) => ({
          id: p.id,
          src: p.src,
          orientation: p.orientation,
        })),
      );
    }
  }, [prints.length]);

  return {
    prints,
    printById,
    albumEntries,
    placed,
    tray,
    chapters,
    full,
    pageCount,
    showStack,
  };
}
