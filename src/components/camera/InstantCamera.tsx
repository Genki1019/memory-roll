"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId, type CSSProperties, type ReactNode } from "react";
import { spring } from "@/lib/motion-tokens";
import { BackFace, ScreenGlass } from "./faces/Back";
import { FrontFace } from "./faces/Front";
import { SideFace } from "./faces/Side";
import { body, rearScreen, toPercent } from "./camera-geometry";
import styles from "./instant-camera.module.css";

type CameraView = "front" | "left" | "back" | "right";

const viewAngle: Record<CameraView, number> = { front: 0, left: 90, back: 180, right: -90 };

const screenRect = toPercent(rearScreen);
const instant = { duration: 0 };
const ratios = {
  "--cam-h-ratio": body.height / body.width,
  "--cam-d-ratio": body.depth / body.width,
  "--cam-screen-r-ratio": rearScreen.radius / body.width,
} as CSSProperties;

type Props = {
  view: CameraView;
  lifted?: boolean;
  onSelect?: () => void;
  onPrint?: () => void;
  screen?: ReactNode;
  className?: string;
};

export function InstantCamera({ view, lifted = false, onSelect, onPrint, screen, className }: Props) {
  const prefix = `cam${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const reduced = useReducedMotion();

  return (
    <div className={[styles.stage, className].filter(Boolean).join(" ")} data-camera="hybrid" style={ratios}>
      <motion.div
        className={styles.shadow}
        animate={{ scale: lifted ? 1.12 : 1, opacity: lifted ? 0.55 : 1 }}
        transition={reduced ? instant : spring.cameraLift}
      />
      <motion.div
        className={styles.lift}
        animate={{ scale: lifted ? 1.12 : 1, y: lifted ? "-6%" : "0%" }}
        transition={reduced ? instant : spring.cameraLift}
      >
        <motion.div
          className={styles.box}
          role="button"
          tabIndex={0}
          aria-label={view === "front" ? "カメラを手に取って背面を見る" : "カメラを正面に戻す"}
          aria-pressed={view !== "front"}
          onClick={onSelect}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelect?.();
            }
          }}
          initial={false}
          animate={{ rotateY: viewAngle[view] }}
          transition={reduced ? instant : { ...spring.cameraTurn, delay: view !== "front" && lifted ? 0.12 : 0 }}
        >
          <div className={`${styles.core} ${styles.coreWide}`} />
          <div className={`${styles.facePlane} ${styles.side} ${styles.left}`}>
            <SideFace prefix={`${prefix}l`} face="left" />
          </div>
          <div className={`${styles.facePlane} ${styles.side} ${styles.right}`}>
            <SideFace prefix={`${prefix}r`} face="right" />
          </div>
          <div className={`${styles.facePlane} ${styles.back}`}>
            <BackFace prefix={`${prefix}b`} onLeverPull={onPrint} />
            <div className={styles.viewport} style={screenRect} data-part="rear-screen-viewport">
              {screen}
            </div>
            <div className={styles.glass} style={screenRect}>
              <ScreenGlass prefix={`${prefix}g`} />
            </div>
          </div>
          <div className={`${styles.facePlane} ${styles.front}`}>
            <FrontFace prefix={`${prefix}f`} />
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
