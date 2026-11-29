import { PHOTO_JPEG_QUALITY } from "./limits";

const HEIC_NAME = /\.(heic|heif)$/i;
const HEIC_SCRIPT = "https://cdn.jsdelivr.net/npm/heic-to@1.6.7/dist/iife/heic-to.js";
const HEIC_INTEGRITY = "sha384-f0j56i/85T2+bZ9Y5sSaw7lvxHImEr3LuncAm2tNkfvJdhfcNBPj7ES//QWvXCYC";

type HeicTo = ((args: { blob: Blob; type: "image/jpeg"; quality: number }) => Promise<Blob>) & { isHeic: (file: File) => Promise<boolean> };

let loading: Promise<HeicTo> | null = null;

function loadHeicTo() {
  loading ??= new Promise<HeicTo>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = HEIC_SCRIPT;
    script.integrity = HEIC_INTEGRITY;
    script.crossOrigin = "anonymous";
    script.onload = () => resolve((window as unknown as { HeicTo: HeicTo }).HeicTo);
    script.onerror = () => {
      loading = null;
      reject(new Error("heic-to"));
    };
    document.head.append(script);
  });
  return loading;
}

export function isPhotoFile(file: File) {
  return file.type.startsWith("image/") || HEIC_NAME.test(file.name);
}

async function canDecode(file: Blob) {
  try {
    (await createImageBitmap(file)).close();
    return true;
  } catch {
    return false;
  }
}

export async function toReadablePhoto(file: File): Promise<Blob | null> {
  if (await canDecode(file)) return file;
  try {
    const heicTo = await loadHeicTo();
    if (!(await heicTo.isHeic(file))) return null;
    return await heicTo({ blob: file, type: "image/jpeg", quality: PHOTO_JPEG_QUALITY });
  } catch {
    return null;
  }
}
