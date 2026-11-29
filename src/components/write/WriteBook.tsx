"use client";

import { AnimatePresence } from "motion/react";
import { routes } from "@/lib/routes";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Cheki } from "@/components/album/Cheki";
import { DividerCard } from "@/components/album/DividerCard";
import { FlipBook, bookPosition, type FaceOptions, type FaceRef } from "@/components/album/FlipBook";
import { PageFace } from "@/components/album/PageFace";
import album from "@/components/album/album.module.css";
import step from "@/components/album/step.module.css";
import { coverStyle } from "@/components/album/cover-style";
import { chapterNumbers, setAlbumEntries, useAlbumEntries, type AlbumEntry } from "@/lib/stores/arrange";
import { POCKETS_PER_PAGE } from "@/lib/album-types";
import { samplePhotos } from "@/lib/sample-albums";
import { addPrints, usePrints } from "@/lib/stores/prints";
import { SINGLE_PAGE_QUERY, useMediaQuery } from "@/lib/use-media-query";
import { readWord, useWords, type WordTarget } from "@/lib/stores/words";
import { Lining } from "./Lining";
import { WordSheet } from "./WordSheet";
import s from "./write-book.module.css";
import { NextStep, StepHeader } from "@/components/flow/StepHeader";
import { useDraftMode } from "@/lib/draft-mode";

export function WriteBook() {
  const prints = usePrints();
  const entries = useAlbumEntries();
  const words = useWords();
  const mode = useDraftMode();
  const singleMatch = useMediaQuery(SINGLE_PAGE_QUERY);
  const single = singleMatch === true;
  const [anchor, setAnchor] = useState(0);
  const [editing, setEditing] = useState<WordTarget | null>(null);

  useEffect(() => {
    if (entries.length > 0 || !new URLSearchParams(window.location.search).has("seed")) return;
    addPrints(samplePhotos.map((p) => ({ id: p.id, src: p.src, orientation: p.orientation })));
    setAlbumEntries([
      { kind: "section", id: "sc-seed-1" },
      ...samplePhotos.slice(0, 7).map((p): AlbumEntry => ({ kind: "print", id: p.id })),
      { kind: "section", id: "sc-seed-2" },
      ...samplePhotos.slice(7, 14).map((p): AlbumEntry => ({ kind: "print", id: p.id })),
    ]);
  }, [entries.length]);

  const printById = useMemo(() => new Map(prints.map((p) => [p.id, p])), [prints]);
  const list = useMemo(() => entries.filter((e) => e.kind === "section" || printById.has(e.id)), [entries, printById]);
  const chapters = useMemo(() => chapterNumbers(list), [list]);
  const pageCount = Math.ceil(list.length / POCKETS_PER_PAGE);
  const bookPages = single ? pageCount + 2 : pageCount;
  const { current, last } = bookPosition(single, anchor, bookPages);

  const open = (target: WordTarget) => setEditing(target);

  const renderPage = (index: number, side: "left" | "right", columns: readonly [boolean, boolean], interactive: boolean) => {
    const start = index * POCKETS_PER_PAGE;
    return (
      <div className={`${album.page} ${side === "left" ? album.left : album.right}`}>
        <div className={album.pockets}>
          {Array.from({ length: POCKETS_PER_PAGE }, (_, k) => {
            const e = list[start + k];
            const text = e ? readWord(words, { kind: e.kind === "section" ? "title" : "note", id: e.id }) : "";
            const sub = e?.kind === "section" ? readWord(words, { kind: "subtitle", id: e.id }) : "";
            return (
              <div key={e?.id ?? `empty-${start + k}`} className={album.pocket}>
                {e && columns[k % 2] ? (
                  <>
                    {e.kind === "section" ? (
                      <DividerCard
                        divider={{ kind: "divider", id: e.id, label: `CHAPTER ${String(chapters.get(e.id) ?? 0).padStart(2, "0")}`, title: text, period: sub || undefined, tone: words.tones[e.id], tilt: 0 }}
                      />
                    ) : (
                      <Cheki photo={{ kind: "photo", id: e.id, src: printById.get(e.id)!.src, orientation: printById.get(e.id)!.orientation, takenAt: "", note: text, tilt: 0 }} interactive={false} />
                    )}
                    {interactive && e.kind === "section" ? (
                      <div className={s.targets}>
                        <button
                          type="button"
                          className={s.target}
                          data-kind="title"
                          data-empty={!text || undefined}
                          aria-label="章のタイトルを書く"
                          onClick={() => open({ kind: "title", id: e.id })}
                        />
                        <button
                          type="button"
                          className={s.target}
                          data-kind="subtitle"
                          data-empty={!sub || undefined}
                          aria-label="章のサブタイトルを書く"
                          onClick={() => open({ kind: "subtitle", id: e.id })}
                        />
                      </div>
                    ) : interactive ? (
                      <button
                        type="button"
                        className={s.target}
                        data-kind="note"
                        data-empty={!text || undefined}
                        aria-label="チェキにひとことを書く"
                        onClick={() => open({ kind: "note", id: e.id })}
                      />
                    ) : null}
                  </>
                ) : null}
                <div className={album.pocketFilm} aria-hidden />
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderFace = (ref: FaceRef, side: "left" | "right", { interactive, columns = [true, true] }: FaceOptions) => {
    if (ref === "blank") return <PageFace page={undefined} side={side} lining="blank" />;
    const page = single ? ref - 1 : ref;
    if (page < 0) return <Lining kind="opening" side={side} text={words.opening} title={words.albumTitle} onWrite={open} />;
    if (page === pageCount) return <Lining kind="closing" side={side} text={words.closing} title={words.albumTitle} onWrite={open} />;
    if (page > pageCount) return <PageFace page={undefined} side={side} lining="blank" />;
    return renderPage(page, side, columns, interactive);
  };

  return (
    <div className={`${album.desk} ${step.step} ${s.desk}`} data-layout={single ? "single" : "spread"} style={coverStyle(words.albumTone)}>
      <StepHeader
        step="write"
        empty={false}
        next={list.length > 0 ? <NextStep href={routes.step(mode, "confirm")} label="次へ" /> : null}
      />

      {list.length === 0 ? (
        <div className={step.empty}>
          <p>まだアルバムにチェキが並んでいません。</p>
          <Link href={routes.step(mode, "arrange")} className={step.back}>
            アルバムに並べる
          </Link>
        </div>
      ) : singleMatch === null ? (
        <div className={album.book} aria-hidden />
      ) : (
        <>
          <div className={step.bookWrap}>
            <FlipBook single={single} pageCount={bookPages} anchor={anchor} onAnchorChange={setAnchor} renderFace={renderFace} locked={editing !== null} swipe={false} />
            <span className={album.stamp} data-stamp>
              {String(current + 1).padStart(2, "0")} / {String(last + 1).padStart(2, "0")}
            </span>
          </div>
          <p className={step.note}>書きたいところをタップしてください。</p>
        </>
      )}

      <AnimatePresence>
        {editing ? <WordSheet key="sheet" target={editing} initial={readWord(words, editing)} onClose={() => setEditing(null)} /> : null}
      </AnimatePresence>
    </div>
  );
}
