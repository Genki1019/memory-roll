"use client";

import { AnimatePresence } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import type { Photo } from "@/lib/album-types";
import { samplePages } from "@/lib/sample-albums";
import { SINGLE_PAGE_QUERY, useMediaQuery } from "@/lib/use-media-query";
import { useSenderName } from "@/lib/stores/me";
import { setOpenedSpread, useOpenedAlbum } from "@/lib/stores/opened-album";
import { DevelopLightbox, type Origin } from "./DevelopLightbox";
import { coverStyle } from "./cover-style";
import { FlipBook, bookPosition, type FaceRef } from "./FlipBook";
import { AlbumLiningContext, PageFace } from "./PageFace";
import s from "./album.module.css";

export function Album({ isPreview = false, className }: { isPreview?: boolean; className?: string }) {
  const opened = useOpenedAlbum();
  const title = opened?.title ?? "ふたりの一年";
  const pages = opened?.content?.pages ?? samplePages;
  const from = useSenderName(opened);
  const lining = useMemo(
    () => ({
      title: opened?.content?.title ?? "",
      opening: opened?.content?.opening ?? "",
      closing: opened?.content?.closing ?? "",
      from,
    }),
    [opened, from],
  );
  const photoById = useMemo(
    () =>
      new Map(
        pages
          .flatMap((p) => p.items)
          .flatMap((it) => (it.kind === "photo" ? [[it.id, it] as const] : [])),
      ),
    [pages],
  );
  const singleMatch = useMediaQuery(SINGLE_PAGE_QUERY);
  const single = singleMatch === true;
  const [anchor, setAnchor] = useState(0);
  const [open, setOpen] = useState<{ photo: Photo; origin: Origin } | null>(
    null,
  );
  const [takenOut, setTakenOut] = useState<string | null>(null);
  const bookPages = single ? pages.length + 2 : pages.length;
  const { current, last } = bookPosition(single, anchor, bookPages);
  const openedId = opened?.id;
  useEffect(() => {
    if (openedId) setOpenedSpread(openedId, single ? 0 : current);
  }, [openedId, single, current]);

  const face = (
    ref: FaceRef,
    side: "left" | "right",
    {
      interactive,
      columns,
    }: { interactive: boolean; columns?: readonly [boolean, boolean] },
  ) => {
    if (ref === "blank")
      return <PageFace page={undefined} side={side} lining="blank" />;
    const index = single ? ref - 1 : ref;
    if (index > pages.length)
      return <PageFace page={undefined} side={side} lining="blank" />;
    const lining =
      index < 0 ? "front" : index >= pages.length ? "back" : undefined;
    return (
      <PageFace
        page={pages[index]}
        side={side}
        lining={lining}
        interactive={interactive}
        hiddenId={takenOut}
        columns={columns}
      />
    );
  };

  const onTap = (e: React.PointerEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-photo]");
    const photo = el ? photoById.get(el.dataset.photo!) : undefined;
    if (el && photo) {
      const r = el.getBoundingClientRect();
      setOpen({
        photo,
        origin: { x: r.left, y: r.top, w: r.width, h: r.height },
      });
      setTakenOut(photo.id);
    }
  };

  return (
    <AlbumLiningContext.Provider value={lining}>
      <div
        className={className ? `${s.desk} ${className}` : s.desk}
        data-layout={single ? "single" : "spread"}
        style={coverStyle(opened?.tone)}
      >
        {isPreview ? null : (
          <header className={s.header}>
            <span className={s.label}>MEMORY ROLL</span>
            <h1 className={s.title}>{title}</h1>
          </header>
        )}

        {singleMatch === null ? (
          <div className={s.book} aria-hidden />
        ) : (
          <FlipBook
            single={single}
            pageCount={bookPages}
            anchor={anchor}
            onAnchorChange={setAnchor}
            renderFace={face}
            locked={open !== null || takenOut !== null}
            onTap={onTap}
          />
        )}

        {isPreview ? null : (
          <footer className={s.footer}>
            <span className={s.stamp}>
              {String(current + 1).padStart(2, "0")} /{" "}
              {String(last + 1).padStart(2, "0")}
            </span>
          </footer>
        )}

        <AnimatePresence onExitComplete={() => setTakenOut(null)}>
          {open ? (
            <DevelopLightbox
              key={open.photo.id}
              photo={open.photo}
              origin={open.origin}
              onClose={() => setOpen(null)}
            />
          ) : null}
        </AnimatePresence>
      </div>
    </AlbumLiningContext.Provider>
  );
}
