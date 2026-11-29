type CameraAction = { type: "import" } | { type: "step"; dir: 1 | -1 } | { type: "toggleOrientation" } | { type: "undo" } | { type: "none" };

const DIAL_CENTER = 0.4;

export function cameraActionAt(e: React.MouseEvent, camera: HTMLElement): CameraAction | null {
  const target = e.target as Element;
  if (target.closest('[data-part="play-button"]')) return { type: "import" };
  if (target.closest('[data-part="back-button"]')) return { type: "undo" };
  if (!target.closest('[data-part="select-button"], [data-part="menu-ok-button"]')) return null;

  const dial = camera.querySelector('[data-part="select-button"]');
  if (!dial) return { type: "none" };
  const r = dial.getBoundingClientRect();
  const x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
  const y = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
  if (Math.hypot(x, y) < DIAL_CENTER) return { type: "none" };
  if (Math.abs(x) >= Math.abs(y)) return { type: "step", dir: x < 0 ? -1 : 1 };
  return { type: "toggleOrientation" };
}
