"use client";

import type { ShelfAlbum } from "@/lib/album-types";
import { useMe } from "@/lib/stores/me";
import s from "./shelf-book.module.css";

const toneStyle = (album: ShelfAlbum) => ({ "--tone": `var(--c-album-${album.tone})` }) as React.CSSProperties;

export function CoverArt({ album }: { album: ShelfAlbum }) {
  const { me } = useMe();
  const received = album.source && me && album.source.ownerId !== me.user.id;
  return (
    <span className={s.cover} data-tone={album.tone} style={toneStyle(album)}>
      <span className={s.coverPlate}>
        <span className={s.coverLabel}>ALBUM</span>
        <span className={s.coverTitle}>{album.title}</span>
        <span className={s.coverMeta}>{album.period}</span>
        {received ? <span className={s.coverFrom}>{album.from} より</span> : null}
      </span>
    </span>
  );
}

export function SpineArt({ album }: { album: ShelfAlbum }) {
  return (
    <span className={s.spine} data-tone={album.tone} style={toneStyle(album)}>
      <span className={s.spineBand} aria-hidden />
      <span className={s.spineTitle}>{album.title}</span>
      <span className={s.spineMeta}>{album.period}</span>
    </span>
  );
}

export function spineOf(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height, tierH: getComputedStyle(el).getPropertyValue("--tier-h") };
}

type Props = { album: ShelfAlbum; hidden: boolean; shown: boolean; onPick: (el: HTMLElement) => void; handlers?: React.HTMLAttributes<HTMLButtonElement> };

export function ShelfBook({ album, hidden, shown, onPick, handlers }: Props) {
  return (
    <button
      type="button"
      className={s.book}
      data-tone={album.tone}
      aria-label={shown ? `${album.title}を開く` : `${album.title}の表紙を見る`}
      aria-pressed={shown}
      data-album-id={album.id}
      data-peek={shown || undefined}
      style={{ ...toneStyle(album), visibility: hidden ? "hidden" : undefined }}
      {...handlers}
      onClick={(e) => {
        e.stopPropagation();
        onPick(e.currentTarget);
      }}
    >
      <span className={s.body}>
        <SpineArt album={album} />
        <span className={s.side} aria-hidden>
          <CoverArt album={album} />
        </span>
      </span>
    </button>
  );
}
