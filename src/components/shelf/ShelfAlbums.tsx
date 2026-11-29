"use client";

import { AnimatePresence } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ShelfAlbum } from "@/lib/album-types";
import { setOpenedAlbum } from "@/lib/stores/opened-album";
import { useMe } from "@/lib/stores/me";
import { showNotice } from "@/lib/stores/notice";
import { loadSavedAlbums, useSavedAlbums } from "@/lib/stores/saved-albums";
import { restoreFromTrash, throwAway } from "@/lib/stores/trash";
import { AlbumOpening } from "./AlbumOpening";
import type { Spine } from "./BookFlyer";
import { HangingPlant } from "./HangingPlant";
import { DragGhost } from "./DragGhost";
import { ShelfBook, SpineArt, spineOf } from "./ShelfBook";
import b from "./shelf-book.module.css";
import { TrashToast } from "./TrashToast";
import { useDragToTrash } from "./use-drag-to-trash";
import s from "./shelf.module.css";

type Opening = { album: ShelfAlbum; from: Spine & { turned: boolean } };

const BOOK_GAP = 6;
const ROW_PADDING = 16 * 2;
const TALLEST_COVER = 0.9 * 0.7;

function capacityOf(row: HTMLElement, withPlant: boolean) {
  const tierH = parseFloat(getComputedStyle(row).getPropertyValue("--tier-h")) || 160;
  const spineW = Math.min(Math.max(30, tierH * 0.19), 46);
  const plantW = withPlant ? Math.min(Math.max(84, tierH * 0.56), 150) : 0;
  const hoverRoom = tierH * TALLEST_COVER - spineW;
  const free = row.clientWidth - ROW_PADDING - plantW - hoverRoom + BOOK_GAP;
  return Math.max(1, Math.floor(free / (spineW + BOOK_GAP)));
}

function rowsOf<T>(list: T[], perRow: number, withPlant: number) {
  const rows: T[][] = [];
  for (let i = 0; i < list.length; i += perRow) rows.push(list.slice(i, i + perRow));
  const last = rows[rows.length - 1];
  if (!last) return [[]];
  if (last.length <= withPlant) return rows;
  if (withPlant < 1) return [...rows, []];
  return [...rows.slice(0, -1), last.slice(0, withPlant), last.slice(withPlant)];
}

export function ShelfAlbums({ albums }: { albums: ShelfAlbum[] }) {
  const [opening, setOpening] = useState<Opening | null>(null);
  const [capacity, setCapacity] = useState({ perRow: Infinity, withPlant: Infinity });
  const measureRef = useRef<HTMLDivElement>(null);
  const saved = useSavedAlbums();
  const { me } = useMe();
  const [tossed, setTossed] = useState<ShelfAlbum | null>(null);
  const toss = useCallback((album: ShelfAlbum) => {
    void throwAway(album.id).then((ok) => ok && setTossed(album));
  }, []);
  const clearTossed = useCallback(() => setTossed(null), []);
  const { drag, bind, consumeClick } = useDragToTrash<ShelfAlbum>(toss);
  const sections = [
    { label: "みんなへ", list: [...saved.filter((a) => a.audience === "group"), ...albums] },
    { label: "あなたと", list: saved.filter((a) => a.audience === "people") },
  ].filter((sec, i) => i === 0 || sec.list.length > 0);

  useEffect(() => {
    void loadSavedAlbums();
  }, []);

  useLayoutEffect(() => {
    const row = measureRef.current;
    if (!row) return;
    const measure = () => setCapacity({ perRow: capacityOf(row, false), withPlant: capacityOf(row, true) });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => observer.disconnect();
  }, []);

  const [shown, setShown] = useState<string | null>(null);

  useEffect(() => {
    if (!shown) return;
    const clear = () => setShown(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && clear();
    window.addEventListener("click", clear);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", clear);
      window.removeEventListener("keydown", onKey);
    };
  }, [shown]);

  const pick = (album: ShelfAlbum, el: HTMLElement) => {
    if (consumeClick()) return;
    if (shown === album.id) open(album, el, true);
    else setShown(album.id);
  };

  const open = (album: ShelfAlbum, el: HTMLElement, turned: boolean) => {
    if (opening) return;
    setOpenedAlbum(album);
    setOpening({ album, from: { ...spineOf(el), turned } });
  };

  return (
    <>
      {sections.map((sec, k) => {
        const lastSection = k === sections.length - 1;
        const rows = lastSection ? rowsOf(sec.list, capacity.perRow, capacity.withPlant) : rowsOf(sec.list, capacity.perRow, Infinity);
        return rows.map((row, i) => (
          <section key={`${k}-${i}`} className={s.tier} aria-label={i === 0 ? `アルバム（${sec.label}）` : `アルバム（${sec.label}・${i + 1}段目）`}>
            <div ref={k === 0 && i === 0 ? measureRef : undefined} className={`${s.items} ${s.albums}`}>
              {row.map((album) => (
                <ShelfBook
                  key={album.id}
                  album={album}
                  hidden={opening?.album.id === album.id || drag?.item.id === album.id}
                  shown={shown === album.id}
                  onPick={(el) => pick(album, el)}
                  handlers={bind(album, !!me && album.source?.ownerId === me.user.id, () => showNotice("もらったアルバムは、くずかごに入れられません"))}
                />
              ))}
            </div>
            {lastSection && i === rows.length - 1 ? <HangingPlant /> : null}
            <div className={s.board} aria-hidden>
              {i === 0 ? <span className={s.boardTag}>{sec.label}</span> : null}
            </div>
          </section>
        ));
      })}
      {drag ? (
        <DragGhost drag={drag} className={b.book}>
          <span className={b.body}>
            <SpineArt album={drag.item} />
          </span>
        </DragGhost>
      ) : null}
      <AnimatePresence>{tossed ? <TrashToast key={tossed.id} message={`「${tossed.title}」をくずかごに入れました`} onUndo={() => restoreFromTrash("album", tossed.id)} onDone={clearTossed} /> : null}</AnimatePresence>
      {opening ? createPortal(<AlbumOpening album={opening.album} from={opening.from} />, document.body) : null}
    </>
  );
}
