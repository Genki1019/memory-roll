import { createContext, useContext } from "react";
import type { Page } from "@/lib/album-types";
import { Cheki } from "./Cheki";
import { DividerCard } from "./DividerCard";
import album from "./album.module.css";
import s from "./page-face.module.css";

type Lining = "front" | "back" | "blank";

export const closingClass = (text: string) => (text.length <= 8 && !text.includes("\n") ? s.liningTitle : s.liningNote);

export const AlbumLiningContext = createContext<{ title: string; opening: string; closing: string; from?: string }>({ title: "", opening: "", closing: "" });

type Props = {
  page: Page | undefined;
  side: "left" | "right";
  lining?: Lining;
  interactive?: boolean;
  hiddenId?: string | null;
  columns?: readonly [boolean, boolean];
};

export function PageFace({ page, side, lining, interactive = true, hiddenId = null, columns = [true, true] }: Props) {
  const words = useContext(AlbumLiningContext);
  const sideClass = side === "left" ? album.left : album.right;

  if (!page) {
    return (
      <div className={`${album.page} ${lining === "blank" ? "" : s.lining} ${sideClass}`}>
        {lining === "front" && words.from ? (
          <span className={s.fromTag}>
            <span className={s.fromLabel}>from</span>
            <span className={`${album.hand} ${s.fromName}`}>{words.from}</span>
          </span>
        ) : null}
        {lining === "front" ? (
          <div className={s.liningInner}>
            <span className={s.liningLabel}>ALBUM No.01</span>
            {words.title ? <span className={`${album.hand} ${s.liningTitle}`}>{words.title}</span> : null}
            {words.opening ? <span className={`${album.hand} ${s.liningNote}`}>{words.opening}</span> : null}
          </div>
        ) : lining === "back" ? (
          <div className={s.liningInner}>
            {words.closing ? <span className={`${album.hand} ${closingClass(words.closing)}`}>{words.closing}</span> : null}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className={`${album.page} ${sideClass}`}>
      <div className={album.pockets}>
        {page.items.map((it, i) => (
          <div key={it.id} className={album.pocket}>
            {columns[i % 2] ? (
              <>
                {it.kind === "photo" ? (
                  <Cheki photo={it} interactive={interactive} hidden={it.id === hiddenId} />
                ) : (
                  <DividerCard divider={it} />
                )}
                <div className={album.pocketFilm} aria-hidden />
              </>
            ) : null}
          </div>
        ))}
      </div>
      {page.margin ? <p className={`${album.hand} ${s.margin}`}>{page.margin}</p> : null}
    </div>
  );
}
