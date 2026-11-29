import type { Transition } from "motion/react";

type Bezier = [number, number, number, number];

export type FlipShape = { kind: "hinge"; bendDeg: number } | { kind: "fold"; radius: number };

export const spring = {
  pageSettle: { type: "spring", stiffness: 140, damping: 22, mass: 1.2 },
  pageReturn: { type: "spring", stiffness: 200, damping: 26, mass: 1 },
  cameraTurn: { type: "spring", stiffness: 70, damping: 16, mass: 1.4 },
  cameraLift: { type: "spring", stiffness: 160, damping: 22, mass: 1 },
  cameraZoom: { type: "spring", stiffness: 90, damping: 18, mass: 1.2 },
  buttonPress: { type: "spring", stiffness: 900, damping: 28, mass: 0.4 },
} satisfies Record<string, Transition>;

const flipShape: Record<"spread" | "single", FlipShape> = {
  spread: { kind: "hinge", bendDeg: 48 },
  single: { kind: "fold", radius: 0.24 },
};

export const scatter = { stagger: 0.04 } as const;

export const draftFan = {
  spring: { type: "spring", stiffness: 260, damping: 24, mass: 0.8 } satisfies Transition,
  stepPx: 104,
  sinkPx: 14,
  angleDeg: 12,
  scale: 1.35,
};

export const chekiInsert = {
  formSec: 0.35,
  flySec: 0.75,
  ease: [0.4, 0, 0.2, 1] as Bezier,
  endScale: 0.5,
} as const;

export const pageTurn = {
  sec: 0.32,
  ease: [0.45, 0, 0.6, 1] as Bezier,
} as const;

export const coverFlip = {
  halfSec: 0.5,
  easeIn: [0.5, 0, 0.9, 0.55] as Bezier,
  easeOut: [0.1, 0.45, 0.5, 1] as Bezier,
} as const;

export const flip = {
  strips: 16,
  shape: flipShape,
  flingVelocity: 0.9,
  tapSlopPx: 8,
  slotFade: 0.25,
} as const;

export const extract = {
  inSec: 1.05,
  outSec: 0.62,
  pullRatio: 0.55,
  pullPart: 0.36,
  inEase: [[0.45, 0, 0.25, 1], [0.2, 0.9, 0.3, 1.02]] as Bezier[],
  outEase: [[0.4, 0, 0.6, 1], [0.3, 0.6, 0.35, 1]] as Bezier[],
} as const;

export const develop = {
  durationSec: 3.2,
  ease: [0.5, 0.02, 0.32, 1] as Bezier,
} as const;

export const leverPull = {
  pulledScale: 0.5,
  pull: { duration: 0.26, ease: [0.35, 0, 0.2, 1] as Bezier },
  release: { type: "spring", stiffness: 420, damping: 18, mass: 0.6 } satisfies Transition,
} as const;

export const printOut = {
  cameraDrop: "24%",
  delay: 0.35,
  duration: 2.2,
  steps: ["100%", "78%", "74%", "50%", "46%", "20%", "16%", "0%"],
  times: [0, 0.16, 0.24, 0.42, 0.5, 0.7, 0.78, 1],
  holdMs: 700,
} as const;

export const openBook = {
  fly: { type: "spring", stiffness: 70, damping: 16, mass: 1.1 } satisfies Transition,
  open: { duration: 0.9, ease: [0.45, 0, 0.2, 1] as Bezier },
  settleMs: 280,
} as const;

export const arrange = {
  pressDelayMs: 280,
  pressTolerancePx: 6,
  liftScale: 1.06,
  turnHoldMs: 650,
  turnHitPadPx: 16,
} as const;

export const closeBook = {
  liningFade: 0.25,
  shelfFade: 0.45,
  holdMs: 120,
} as const;

export const confirmTap = {
  armedMs: 4000,
};

export const fade = {
  out: 0.15,
  short: 0.2,
  layer: 0.25,
  reduced: 0.3,
  reducedDelay: 0.1,
  backdropIn: 0.45,
  backdropDelay: 0.2,
  backdropOut: 0.4,
  hintIn: 0.6,
};

export const dragScroll = {
  edgePx: 96,
  maxPxPerFrame: 16,
} as const;

export const refuse = {
  shakePx: 4,
  durationMs: 320,
  noticeMs: 3200,
} as const;
