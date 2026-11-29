"use client";

import { motion, useAnimate, useReducedMotion } from "motion/react";
import { routes } from "@/lib/routes";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import type { ShelfAlbum } from "@/lib/album-types";
import { closeBook, fade, openBook } from "@/lib/motion-tokens";
import { getOpenedSpread } from "@/lib/stores/opened-album";
import { BookFlyer, closedBookRect, shelfFlight, type Rect, type Spine } from "./BookFlyer";
import { spineOf } from "./ShelfBook";
import { Shelf } from "./Shelf";
import s from "./album-closing.module.css";

export function AlbumClosing({ album }: { album: ShelfAlbum }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [rects, setRects] = useState<{ book: Rect; spine: Spine } | null>(null);
  const spineRef = useRef<HTMLElement | null>(null);
  const [spread] = useState(() => getOpenedSpread(album.id));

  useLayoutEffect(() => {
    router.prefetch(routes.shelf);
    const frame = requestAnimationFrame(() => {
      const book = closedBookRect(document);
      const spineEl = scope.current?.querySelector<HTMLElement>(`[data-album-id="${CSS.escape(album.id)}"]`);
      if (!book || !spineEl) return;
      spineEl.style.visibility = "hidden";
      spineRef.current = spineEl;
      setRects({ book, spine: spineOf(spineEl) });
    });
    return () => cancelAnimationFrame(frame);
  }, [album.id, router, scope]);

  useLayoutEffect(() => {
    if (!rects) return;
    let cancelled = false;
    const body = document.body;
    const run = async () => {
      if (reduce) {
        await animate("[data-layer=shelf]", { opacity: 1 }, { duration: fade.layer });
        if (spineRef.current) spineRef.current.style.visibility = "";
        router.push(routes.shelf);
        return;
      }
      await animate("[data-layer=cover-back]", { opacity: [0, 1] }, { duration: closeBook.liningFade });
      body.classList.add(s.closingBody);
      await animate("[data-layer=cover]", { rotateY: [-180, 0] }, openBook.open);
      if (cancelled) return;
      const end = shelfFlight(spineRef.current ? spineOf(spineRef.current) : rects.spine, rects.book);
      await Promise.all([
        animate("[data-layer=shelf]", { opacity: 1 }, { duration: closeBook.shelfFade }),
        animate("[data-layer=flyer]", { x: end.x, y: end.y, scale: end.scale }, openBook.fly),
        animate("[data-layer=turn]", { rotateY: [0, end.rotateY] }, openBook.fly),
      ]);
      if (cancelled) return;
      if (spineRef.current) spineRef.current.style.visibility = "";
      await animate("[data-layer=flyer]", { opacity: 0 }, { duration: 0 });
      await new Promise((done) => window.setTimeout(done, closeBook.holdMs));
      if (cancelled) return;
      router.push(routes.shelf);
    };
    void run();
    return () => {
      cancelled = true;
      body.classList.remove(s.closingBody);
    };
  }, [rects, reduce, animate, router]);

  return (
    <div ref={scope} className={s.overlay} aria-hidden>
      <motion.div className={s.shelf} data-layer="shelf" initial={{ opacity: 0 }}>
        <Shelf />
      </motion.div>
      {rects ? <BookFlyer album={album} target={rects.book} spine={rects.spine} spread={spread} startOpen /> : null}
    </div>
  );
}

