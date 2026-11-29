"use client";

import { useCallback, useEffect, useState } from "react";
import type { ShelfAlbum } from "@/lib/album-types";
import { isTone } from "@/lib/limits";
import { reloadTrash, useTrash } from "@/lib/stores/trash";
import { SpineArt } from "./ShelfBook";
import { ShelfSheet } from "./ShelfSheet";
import { TrashFloor } from "./TrashFloor";
import s from "./trash-basket.module.css";

export function TrashBasket() {
  const trash = useTrash();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const count = trash.albums.length + trash.groups.length;
  const peeking: ShelfAlbum[] = trash.albums.slice(0, 3).map((a) => ({ id: a.id, title: a.title, period: "", tone: isTone(a.tone) ? a.tone : 1, audience: "group" }));

  useEffect(() => {
    void reloadTrash();
  }, []);


  return (
    <>
      <button type="button" className={s.basket} data-trash-basket onClick={() => setOpen(true)} aria-label={count > 0 ? `くずかご（${count}つ入っています）` : "くずかご（からっぽ）"}>
        <span className={s.mouth} aria-hidden>
          {peeking.map((album, i) => (
            <span key={album.id} className={s.peek} data-tone={album.tone} style={{ "--i": i, "--tone": `var(--c-album-${album.tone})` } as React.CSSProperties}>
              <SpineArt album={album} />
            </span>
          ))}
        </span>
        <span className={s.body} aria-hidden />
        <span className={s.rim} aria-hidden />
      </button>
      <ShelfSheet open={open} onClose={close} label="くずかご" closeLabel="かごにもどす" placement="floor">
        <TrashFloor trash={trash} />
      </ShelfSheet>
    </>
  );
}
