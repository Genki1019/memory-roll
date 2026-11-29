import type { CSSProperties } from "react";
import type { Area, Point } from "react-easy-crop";
import type { Orientation } from "./album-types";
import { fetchBlob } from "./fetch-blob";
import { PHOTO_JPEG_QUALITY, PHOTO_MAX_EDGE_PX } from "./limits";

export type Crop = { position: Point; zoom: number; area: Area | null; pixels: Area | null };

export const NO_CROP: Crop = { position: { x: 0, y: 0 }, zoom: 1, area: null, pixels: null };

export const WINDOW_RATIO: Record<Orientation, number> = { portrait: 46 / 62, landscape: 62 / 46 };

export function cropStyle({ area }: Crop): CSSProperties | undefined {
  if (!area) return undefined;
  return {
    objectFit: "fill",
    width: `${10000 / area.width}%`,
    height: `${10000 / area.height}%`,
    left: `${(-area.x * 100) / area.width}%`,
    top: `${(-area.y * 100) / area.height}%`,
    right: "auto",
    bottom: "auto",
  };
}

export async function cropImage(src: string, { pixels }: Crop): Promise<string> {
  if (!pixels) return src;
  const bitmap = await createImageBitmap(await fetchBlob(src));
  const scale = Math.min(1, PHOTO_MAX_EDGE_PX / Math.max(pixels.width, pixels.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(pixels.width * scale);
  canvas.height = Math.round(pixels.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, pixels.x, pixels.y, pixels.width, pixels.height, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", PHOTO_JPEG_QUALITY));
  return blob ? URL.createObjectURL(blob) : src;
}
