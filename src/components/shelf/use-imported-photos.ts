import { useEffect, useRef, useState } from "react";
import { NO_CROP, type Crop } from "@/lib/crop";
import type { Orientation } from "@/lib/album-types";
import { isPhotoFile, toReadablePhoto } from "@/lib/readable-photo";

export type ImportedPhoto = { id: string; src: string; orientation: Orientation; crop: Crop };

function loadShape(src: string) {
  return new Promise<Orientation>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth > img.naturalHeight ? "landscape" : "portrait");
    img.onerror = () => resolve("portrait");
    img.src = src;
  });
}

export function useImportedPhotos() {
  const [photos, setPhotos] = useState<ImportedPhoto[]>([]);
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [history, setHistory] = useState<ImportedPhoto[][]>([]);
  const before = useRef<ImportedPhoto[] | null>(null);
  const isTouched = useRef(false);
  const urls = useRef<string[]>([]);

  useEffect(() => {
    return () => urls.current.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const step = (d: 1 | -1) => {
    if (photos.length === 0) return;
    setDir(d);
    setIndex((i) => (i + d + photos.length) % photos.length);
  };

  const keepAll = () => {
    urls.current = [];
  };

  const beginEdit = () => {
    before.current = photos;
    isTouched.current = false;
  };

  const endEdit = () => {
    const snapshot = before.current;
    before.current = null;
    if (snapshot && (isTouched.current || snapshot.length !== photos.length)) setHistory((h) => [...h, snapshot]);
  };

  const undo = () => {
    const last = history.at(-1);
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    setPhotos(last);
    setIndex((i) => Math.min(i, Math.max(0, last.length - 1)));
  };

  const touch = () => {
    isTouched.current = true;
  };

  const toggleOrientation = () => {
    setHistory((h) => [...h, photos]);
    setPhotos((list) => list.map((p, i) => (i === index ? { ...p, orientation: p.orientation === "portrait" ? "landscape" : "portrait", crop: NO_CROP } : p)));
  };

  const setCrop = (crop: Crop) => setPhotos((list) => list.map((p, i) => (i === index ? { ...p, crop } : p)));

  const importFiles = async (files: FileList | null) => {
    const images = [...(files ?? [])].filter(isPhotoFile);
    if (images.length === 0) return;
    const readable = await Promise.all(images.map(toReadablePhoto));
    const added = await Promise.all(
      readable.flatMap((blob) => (blob ? [blob] : [])).map(async (blob) => {
        const src = URL.createObjectURL(blob);
        urls.current.push(src);
        return { id: `up-${crypto.randomUUID()}`, src, orientation: await loadShape(src), crop: NO_CROP };
      }),
    );
    if (added.length === 0) return;
    setDir(1);
    setIndex(photos.length);
    setPhotos((prev) => [...prev, ...added]);
  };

  return { photos, current: photos[index] as ImportedPhoto | undefined, index, dir, step, keepAll, toggleOrientation, setCrop, importFiles, beginEdit, endEdit, undo, touch };
}
