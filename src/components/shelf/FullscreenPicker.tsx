import { motion, type Transition } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { fade } from "@/lib/motion-tokens";
import { ChekiInsert, type InsertPath } from "./ChekiInsert";
import type { ImportedPhoto } from "./use-imported-photos";
import s from "./fullscreen-picker.module.css";
import { useModal } from "@/lib/use-modal";

export type ZoomFrom = { x: number; y: number; scale: number; stageW: number };

const LCD_RATIO = 3 / 4;

export function zoomFromLcd(lcd: HTMLElement): ZoomFrom {
  const r = lcd.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const stageW = Math.min(vw - 24, (vh - 160) * LCD_RATIO);
  return { x: r.left + r.width / 2 - vw / 2, y: r.top + r.height / 2 - vh / 2, scale: r.width / stageW, stageW };
}

function pathTo(area: HTMLElement, from: ZoomFrom): InsertPath {
  return {
    window: area.getBoundingClientRect(),
    target: { x: window.innerWidth / 2 + from.x, y: window.innerHeight / 2 + from.y, width: from.stageW * from.scale },
  };
}

type Props = {
  from: ZoomFrom;
  transition: Transition;
  reduce: boolean;
  photo: ImportedPhoto | undefined;
  children: ReactNode;
  onClose: () => void;
  onStep: (d: 1 | -1) => void;
  onImport: () => void;
};

export function FullscreenPicker({ from, transition, reduce, photo, children, onClose, onStep, onImport }: Props) {
  const [usesCheki] = useState(!reduce && !!photo);
  const [isSettled, setIsSettled] = useState(reduce || usesCheki);
  const [entering, setEntering] = useState<InsertPath | null>(null);
  const [isShown, setShown] = useState(!usesCheki);
  const [insert, setInsert] = useState<InsertPath | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const cropArea = () => stageRef.current?.querySelector<HTMLElement>('[data-testid="cropper"]');

  useEffect(() => {
    if (!usesCheki || entering || isShown) return;
    let frame = 0;
    let tries = 0;
    const look = () => {
      const area = cropArea();
      if (area && area.getBoundingClientRect().width > 0) return setEntering(pathTo(area, from));
      if (++tries > 60) return setShown(true);
      frame = requestAnimationFrame(look);
    };
    frame = requestAnimationFrame(look);
    return () => cancelAnimationFrame(frame);
  }, [usesCheki, entering, isShown, from]);

  const close = () => {
    const area = cropArea();
    if (reduce || !photo || !area || insert || !isShown) return onClose();
    setInsert(pathTo(area, from));
  };
  useModal(true, close);
  const hidden = { opacity: 0, transition: { duration: fade.short } };
  const chrome = {
    initial: { opacity: 0 },
    animate: insert || !isShown ? hidden : { opacity: 1, transition: { delay: reduce || usesCheki ? 0 : 0.25 } },
    exit: { opacity: 0, transition: { duration: fade.out } },
  };

  return (
    <motion.div role="dialog" aria-modal aria-label="写真の位置合わせ" style={{ "--stage-w": `${from.stageW}px` } as React.CSSProperties}>
      <motion.div
        className={s.backdrop}
        initial={{ opacity: 0 }}
        animate={insert || !isShown ? hidden : { opacity: 1, transition: { duration: usesCheki || reduce ? 0 : 0.3 } }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduce ? 0 : 0.3 }}
        onClick={close}
      />
      <motion.div
        ref={stageRef}
        className={s.stage}
        initial={usesCheki ? { opacity: 0 } : { x: from.x, y: from.y, scale: from.scale }}
        animate={insert || !isShown ? { x: 0, y: 0, scale: 1, ...hidden } : { x: 0, y: 0, scale: 1, opacity: 1, transition: { ...transition, opacity: { duration: 0 } } }}
        exit={{ x: from.x, y: from.y, scale: from.scale }}
        transition={transition}
        onAnimationComplete={() => !usesCheki && setIsSettled(true)}
      >
        {isSettled ? children : null}
      </motion.div>
      <motion.div className={s.bar} data-edge="top" {...chrome}>
        <button type="button" className={s.textButton} onClick={close}>
          カメラに戻す
        </button>
      </motion.div>
      <motion.button type="button" className={s.arrow} data-side="left" aria-label="前の写真" onClick={() => onStep(-1)} {...chrome}>
        <span aria-hidden className={s.chevronLeft} />
      </motion.button>
      <motion.button type="button" className={s.arrow} data-side="right" aria-label="次の写真" onClick={() => onStep(1)} {...chrome}>
        <span aria-hidden className={s.chevronRight} />
      </motion.button>
      <motion.div className={s.bar} data-edge="bottom" {...chrome}>
        <button type="button" className={s.textButton} onClick={onImport}>
          ＋ 写真を取り込む
        </button>
      </motion.div>
      {entering && photo ? (
        <ChekiInsert path={entering} direction="out" src={photo.src} crop={photo.crop} orientation={photo.orientation} onDone={() => {
            setShown(true);
            setEntering(null);
          }} />
      ) : null}
      {insert && photo ? <ChekiInsert path={insert} direction="in" src={photo.src} crop={photo.crop} orientation={photo.orientation} onDone={onClose} /> : null}
    </motion.div>
  );
}
