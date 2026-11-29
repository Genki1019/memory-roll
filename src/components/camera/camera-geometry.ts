export const body = {
  width: 870,
  height: 1229,
  depth: 360,
  radius: 6,
} as const;

const margin = 54;
const strip = 190;

export const rearScreen = {
  x: 132,
  y: 210,
  width: 480,
  height: 640,
  radius: 10,
} as const;

const frontPanel = { x: strip, y: margin, w: body.width - strip - 40, h: body.height - margin * 2, r: 14 };
const stripX = strip / 2;

export const front = {
  panel: frontPanel,
  stripX,
  lens: { cx: frontPanel.x + frontPanel.w / 2, cy: body.height / 2, dial: 252, barrel: 233, ring: 214, glass: 142 },
  flash: { x: stripX - 62, y: margin, w: 124, h: 232 },
  shutter: { cy: 420, r: 78 },
  mirror: { cy: body.height / 2, w: 84, h: 112 },
  power: { cx: frontPanel.x + frontPanel.w - 92, cy: 1060, r: 66 },
} as const;

const leverPivotR = 74;
const leverArm = 130;
const leverTop = body.height - leverPivotR * 2 - leverArm;

export const side = {
  corner: 80,
  panel: { x: 30, y: margin, w: body.depth - 60, h: body.height - margin * 2, r: 56 },
  dial: { cx: 43, cy: 330, r: 86, collar: 16 },
  shoe: { y: 500, h: 190, w: 120, lip: 22 },
  reset: { cy: 790, r: 28 },
  bigButton: { cy: 900, r: 56 },
  lever: {
    pivotR: leverPivotR,
    armW: 44,
    plateW: 16,
    top: leverTop,
    third: leverTop + (body.height - leverTop) / 3,
  },
} as const;

const keySize = 66;
const keyGap = 30;
const pad = { cx: rearScreen.x + 96, cy: rearScreen.y + rearScreen.height + 112, r: 66, center: 30 };
const backLeverW = 46;

export const back = {
  door: { x: 36, y: margin, w: body.width - 36 - 110, h: body.height - margin * 2, r: 16 },
  pad,
  key: { size: keySize, radius: 20 },
  keys: (["back-button", "play-button", "function-button"] as const).map((part, i) => ({
    part,
    cx: pad.cx + pad.r + keyGap + keySize / 2 + i * (keySize + keyGap),
  })),
  surround: {
    x: rearScreen.x - 56,
    y: rearScreen.y - 56,
    w: rearScreen.width + 112,
    h: rearScreen.height + 56 + 112 + pad.r + 50,
    r: 26,
  },
  recessW: 40,
  dialGap: keySize * 0.7,
  dialChord: Math.sqrt(side.dial.r ** 2 - side.dial.cx ** 2),
  lever: {
    x: body.width - backLeverW,
    w: backLeverW,
    bulge: 12,
    len: body.height - leverTop,
  },
} as const;

export const toPercent = (r: { x: number; y: number; width: number; height: number }) => ({
  left: `${(r.x / body.width) * 100}%`,
  top: `${(r.y / body.height) * 100}%`,
  width: `${(r.width / body.width) * 100}%`,
  height: `${(r.height / body.height) * 100}%`,
});
