import { motion } from "motion/react";
import { useMemo } from "react";
import { AlbumLiningContext, PageFace } from "@/components/album/PageFace";
import { useSenderName } from "@/lib/stores/me";
import type { Page, ShelfAlbum } from "@/lib/album-types";
import { SINGLE_PAGE_QUERY, useMediaQuery } from "@/lib/use-media-query";
import { CoverArt, SpineArt } from "./ShelfBook";
import s from "./book-flyer.module.css";

export type Rect = { left: number; top: number; width: number; height: number };
export type Spine = Rect & { tierH: string };

const COVER_PAD = 9;

export function closedBookRect(root: ParentNode): Rect | null {
  const book = root.querySelector<HTMLElement>("[data-album-book]");
  const right = book?.querySelector<HTMLElement>("[data-right]");
  if (!book || !right) return null;
  const b = book.getBoundingClientRect();
  const r = right.getBoundingClientRect();
  return { left: r.left, top: b.top, width: b.right - r.left, height: b.height };
}

export function shelfFlight(spine: Rect, target: Rect, turned = false) {
  return {
    x: (turned ? spine.left : spine.left + spine.width) - target.left,
    y: spine.top + spine.height / 2 - (target.top + target.height / 2),
    scale: spine.height / target.height,
    rotateY: turned ? 0 : 90,
  };
}

function leftFaceOf(pages: Page[], spread: number) {
  const index = spread * 2 - 1;
  if (index < 0) return { page: undefined, lining: "front" as const };
  if (index < pages.length) return { page: pages[index], lining: undefined };
  return { page: undefined, lining: index === pages.length ? ("back" as const) : ("blank" as const) };
}

type Props = { album: ShelfAlbum; target: Rect; spine: Spine; startOpen?: boolean; spread?: number };

export function BookFlyer({ album, target, spine, startOpen = false, spread = 0 }: Props) {
  const single = useMediaQuery(SINGLE_PAGE_QUERY) === true;
  const from = useSenderName(album);
  const { title = "", opening = "", closing = "" } = album.content ?? {};
  const lining = useMemo(() => ({ title, opening, closing, from }), [title, opening, closing, from]);
  const left = single ? { page: undefined, lining: "blank" as const } : leftFaceOf(album.content?.pages ?? [], spread);
  return (
    <motion.div
      className={s.flyer}
      data-layer="flyer"
      style={
        {
          left: target.left,
          top: target.top,
          width: target.width,
          height: target.height,
          "--spine-w": `${(spine.width * target.height) / spine.height}px`,
          "--page-w": `${target.width - COVER_PAD}px`,
          "--cover-pad": `${COVER_PAD}px`,
          "--c-cover": `var(--c-album-${album.tone})`,
        } as React.CSSProperties
      }
    >
      <div className={s.lens}>
        <div className={s.turn} data-layer="turn">
          <div className={s.spineFace}>
            <div
              className={s.spineArt}
              style={
                {
                  width: spine.width,
                  height: spine.height,
                  transform: `scale(${target.height / spine.height})`,
                  "--tier-h": spine.tierH,
                  "--h": `${spine.height}px`,
                } as React.CSSProperties
              }
            >
              <SpineArt album={album} />
            </div>
          </div>
          <div className={s.cover} data-layer="cover" style={startOpen ? { transform: "rotateY(-180deg)" } : undefined}>
            <div className={s.front}>
              <CoverArt album={album} />
            </div>
            <div className={s.back} data-layer="cover-back" style={startOpen ? { opacity: 0 } : undefined}>
              <div className={s.lining}>
                  <AlbumLiningContext.Provider value={lining}>
                    <PageFace page={left.page} side="left" lining={left.lining} interactive={false} />
                  </AlbumLiningContext.Provider>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
