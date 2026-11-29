"use client";

import { motion, useReducedMotion } from "motion/react";
import { useRef } from "react";
import type { Photo } from "@/lib/album-types";
import { develop, extract, fade } from "@/lib/motion-tokens";
import { ChekiFace } from "./Cheki";
import cheki from "./cheki.module.css";
import s from "./develop-lightbox.module.css";
import { useModal } from "@/lib/use-modal";

export type Origin = { x: number; y: number; w: number; h: number };

type Props = { photo: Photo; origin: Origin; onClose: () => void };

const CARD_RATIO = 86 / 54;

function targetSize(landscape: boolean) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (landscape) {
    const w = Math.min(vw - 32, 560, (vh - 200) * CARD_RATIO);
    return { w, h: w / CARD_RATIO };
  }
  const w = Math.min(vw * 0.78, 380, (vh - 200) / CARD_RATIO);
  return { w, h: w * CARD_RATIO };
}

export function DevelopLightbox({ photo, origin, onClose }: Props) {
  const reduce = useReducedMotion();
  const pressedHere = useRef(false);
  const landscape = photo.orientation === "landscape";
  const { w, h } = targetSize(landscape);
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const shortSide = landscape ? h : w;
  const fromScale = Math.min(origin.w, origin.h / CARD_RATIO) / shortSide;
  const fromX = origin.x + origin.w / 2 - vw / 2;
  const fromY = origin.y + origin.h / 2 - vh / 2;
  const pulledY = fromY - origin.h * extract.pullRatio;
  const fromRotate = photo.tilt + (landscape ? 90 : 0);
  const restRotate = landscape ? 0.8 : -1.5;

  useModal(true, onClose);

  const start = reduce ? fade.reducedDelay : extract.inSec;
  const layerFade = (delay: number, duration: number) =>
    reduce ? { duration: fade.reduced, delay: fade.reducedDelay } : { delay: start + delay, duration, ease: develop.ease };

  const cardIn = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1, rotate: restRotate }, exit: { opacity: 0, transition: { duration: fade.short } } }
    : {
        initial: { x: fromX, y: fromY, scale: fromScale, rotate: fromRotate },
        animate: {
          x: [fromX, fromX, 0],
          y: [fromY, pulledY, 0],
          scale: [fromScale, fromScale * 1.04, 1],
          rotate: [fromRotate, fromRotate, restRotate],
          transition: { duration: extract.inSec, times: [0, extract.pullPart, 1], ease: extract.inEase },
        },
        exit: {
          x: [0, fromX, fromX],
          y: [0, pulledY, fromY],
          scale: [1, fromScale * 1.04, fromScale],
          rotate: [restRotate, fromRotate, fromRotate],
          transition: { duration: extract.outSec, times: [0, 1 - extract.pullPart, 1], ease: extract.outEase },
        },
      };

  return (
    <div
      className={s.lightbox}
      role="dialog"
      aria-modal
      aria-label="写真を拡大"
      onPointerDown={() => (pressedHere.current = true)}
      onClick={() => pressedHere.current && onClose()}
    >
      <motion.div
        className={s.backdrop}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: fade.backdropIn, delay: reduce ? 0 : fade.backdropDelay } }}
        exit={{ opacity: 0, transition: { duration: fade.backdropOut } }}
      />
      <div className={s.lightboxStage}>
        <motion.div className={`${cheki.chekiCard} ${s.chekiLarge}`} style={{ width: w, height: h }} {...cardIn}>
          <div className={s.developStage} data-orientation={photo.orientation}>
            <ChekiFace photo={photo} stamp />
            <div className={s.devLayers} data-orientation={photo.orientation}>
              <motion.div className={s.devDodge} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={layerFade(0.1, develop.durationSec * 0.85)} />
              <motion.div className={s.devCast} initial={{ opacity: 0.55 }} animate={{ opacity: 0 }} transition={layerFade(0.4, develop.durationSec * 0.8)} />
              <motion.div className={s.devMono} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={layerFade(0.25, develop.durationSec)} />
              <motion.div className={s.devMilk} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={layerFade(0, develop.durationSec * 0.45)} />
            </div>
          </div>
        </motion.div>
      </div>
      <motion.p
        className={s.lightboxHint}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { delay: reduce ? 0 : start + develop.durationSec, duration: fade.hintIn } }}
        exit={{ opacity: 0, transition: { duration: fade.out } }}
      >
        タップでアルバムに戻す
      </motion.p>
    </div>
  );
}
