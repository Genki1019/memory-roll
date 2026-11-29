"use client";

import { motion, useAnimate, useReducedMotion } from "motion/react";
import { routes } from "@/lib/routes";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { AlbumWithReturn } from "./AlbumWithReturn";
import type { ShelfAlbum } from "@/lib/album-types";
import { closeBook, fade, openBook } from "@/lib/motion-tokens";
import { BookFlyer, closedBookRect, shelfFlight, type Rect, type Spine } from "./BookFlyer";
import s from "./album-opening.module.css";

type Props = { album: ShelfAlbum; from: Spine & { turned: boolean } };

export function AlbumOpening({ album, from }: Props) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const [target, setTarget] = useState<Rect | null>(null);
  const [leftHidden, setLeftHidden] = useState(true);
  const [isFlying, setFlying] = useState(true);

  useLayoutEffect(() => {
    router.prefetch(routes.album(album.id));
    if (scope.current) setTarget(closedBookRect(scope.current));
  }, [album.id, router, scope]);

  useLayoutEffect(() => {
    if (!target) return;
    let cancelled = false;
    const run = async () => {
      if (reduce) {
        setFlying(false);
        await animate("[data-layer=album]", { opacity: 1 }, { duration: fade.layer });
        setLeftHidden(false);
        router.push(routes.album(album.id));
        return;
      }
      const start = shelfFlight(from, target, from.turned);
      await Promise.all([
        animate("[data-layer=album]", { opacity: 1 }, { duration: closeBook.shelfFade }),
        animate("[data-layer=flyer]", { x: [start.x, 0], y: [start.y, 0], scale: [start.scale, 1] }, openBook.fly),
        animate("[data-layer=turn]", { rotateY: [start.rotateY, 0] }, openBook.fly),
      ]);
      if (cancelled) return;
      setFlying(false);
      await animate("[data-layer=cover]", { rotateY: -180 }, openBook.open);
      if (cancelled) return;
      setLeftHidden(false);
      await Promise.all([
        animate("[data-layer=cover-back]", { opacity: 0 }, { duration: fade.short }),
        new Promise((done) => window.setTimeout(done, openBook.settleMs)),
      ]);
      router.push(routes.album(album.id));
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [target, from, reduce, animate, router, album.id]);

  return (
    <div
      ref={scope}
      className={s.overlay}
      data-left-hidden={leftHidden || undefined}
      data-flying={isFlying || undefined}
      aria-hidden
    >
      <motion.div className={s.album} data-layer="album" initial={{ opacity: 0 }}>
        <AlbumWithReturn />
      </motion.div>
      {target ? <BookFlyer album={album} target={target} spine={from} /> : null}
    </div>
  );
}
