"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRef } from "react";
import { cropStyle } from "@/lib/crop";
import type { ImportedPhoto } from "./use-imported-photos";
import s from "./photo-picker.module.css";

const SWIPE_PX = 36;

type Props = {
  photos: ImportedPhoto[];
  index: number;
  dir: 1 | -1;
  onStep: (d: 1 | -1) => void;
  onTap?: () => void;
};

export function PhotoPicker({ photos, index, dir, onStep, onTap }: Props) {
  const startX = useRef<number | null>(null);
  const photo = photos[index];

  if (!photo) {
    return (
      <div className={s.screen}>
        <p className={s.empty}>
          ▷ ボタンで
          <br />
          写真を取り込む
        </p>
      </div>
    );
  }

  return (
    <div
      className={s.screen}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        e.stopPropagation();
        startX.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (startX.current === null) return;
        const dx = e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > SWIPE_PX) onStep(dx < 0 ? 1 : -1);
        else onTap?.();
      }}
    >
      <div className={s.preview}>
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.div
            key={photo.id}
            className={s.cheki}
            data-shape={photo.orientation}
            initial={{ x: `${dir * 60}%`, opacity: 0 }}
            animate={{ x: "0%", opacity: 1 }}
            exit={{ x: `${dir * -60}%`, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
          >
            {photo.orientation === "landscape" ? (
              <div className={s.lying}>
                <div className={s.photo}>
                  <img src={photo.src} alt="" draggable={false} style={cropStyle(photo.crop)} />
                </div>
              </div>
            ) : (
              <div className={s.photo}>
                <img src={photo.src} alt="" draggable={false} style={cropStyle(photo.crop)} />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {photos.length > 1 ? (
        <>
          <span className={`${s.side} ${s.sideLeft}`} aria-hidden>
            ◀
          </span>
          <span className={`${s.side} ${s.sideRight}`} aria-hidden>
            ▶
          </span>
        </>
      ) : null}

      <div className={s.status}>
        <span>タップで位置合わせ</span>
        <span className={s.count}>
          {String(index + 1).padStart(2, "0")}/{String(photos.length).padStart(2, "0")}
        </span>
      </div>

      <div className={s.lcdFoot}>
        <span className={s.orientationBox}>
          <span className={s.arrows} aria-hidden>
            ▲▼
          </span>
          <motion.span
            key={photo.orientation}
            className={s.orientation}
            initial={{ opacity: 0, y: "30%" }}
            animate={{ opacity: 1, y: "0%" }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
          >
            {photo.orientation === "landscape" ? "よこ" : "たて"}
          </motion.span>
        </span>
        <span>レバーでプリント</span>
      </div>
    </div>
  );
}
