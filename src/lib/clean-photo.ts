import { fetchBlob } from "./fetch-blob";
import { PHOTO_JPEG_QUALITY, PHOTO_MAX_EDGE_PX } from "./limits";

export async function cleanPhoto(src: string): Promise<Blob> {
  const blob = await fetchBlob(src);
  if (!src.startsWith("blob:") && blob.type === "image/jpeg") return blob;
  const bitmap = await createImageBitmap(blob);
  const scale = Math.min(1, PHOTO_MAX_EDGE_PX / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", PHOTO_JPEG_QUALITY));
}
