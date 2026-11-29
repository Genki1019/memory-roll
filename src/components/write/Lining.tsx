"use client";

import album from "@/components/album/album.module.css";
import { closingClass } from "@/components/album/PageFace";
import type { WordTarget } from "@/lib/stores/words";
import lining from "@/components/album/page-face.module.css";
import s from "./write-book.module.css";

type LiningProps = {
  kind: "opening" | "closing";
  side: "left" | "right";
  text: string;
  title: string;
  onWrite: (target: WordTarget) => void;
};

export function Lining({ kind, side, text, title, onWrite }: LiningProps) {
  return (
    <div className={`${album.page} ${lining.lining} ${side === "left" ? album.left : album.right}`}>
      <div className={lining.liningInner}>
        {kind === "opening" ? (
          <>
            <span className={lining.liningLabel}>ALBUM No.01</span>
            {title ? (
              <span className={`${album.hand} ${lining.liningTitle} ${s.titleTap}`}>
                {title}
                <button type="button" className={s.titleHit} aria-label="アルバムの名前を書きなおす" onClick={() => onWrite({ kind: "albumTitle" })} />
              </span>
            ) : (
              <button type="button" className={s.liningWord} data-empty onClick={() => onWrite({ kind: "albumTitle" })}>
                <span className={album.hand}>アルバムの名前を書く</span>
              </button>
            )}
          </>
        ) : null}
        <button type="button" className={s.liningWord} data-empty={!text || undefined} onClick={() => onWrite({ kind })}>
          <span className={`${album.hand} ${kind === "closing" && text ? closingClass(text) : ""}`}>
            {text || (kind === "opening" ? "はじめのことばを書く" : "おわりのことばを書く")}
          </span>
        </button>
      </div>
    </div>
  );
}
