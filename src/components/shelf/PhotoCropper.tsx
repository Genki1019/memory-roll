"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Cropper, { type MediaSize, type Size } from "react-easy-crop";
import { WINDOW_RATIO, type Crop } from "@/lib/crop";
import type { ImportedPhoto } from "./use-imported-photos";
import s from "./photo-cropper.module.css";

const MARGIN_PX = 28;

function fitWindow(box: Size, ratio: number): Size {
  const w = Math.max(0, box.width - MARGIN_PX * 2);
  const h = Math.max(0, box.height - MARGIN_PX * 2);
  return w / h > ratio ? { width: h * ratio, height: h } : { width: w, height: w / ratio };
}

export function PhotoCropper({ photo, onCrop, onTouch }: { photo: ImportedPhoto; onCrop: (crop: Crop) => void; onTouch: () => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Size | null>(null);
  const [media, setMedia] = useState<MediaSize | null>(null);
  const [position, setPosition] = useState(photo.crop.position);
  const [zoom, setZoom] = useState(photo.crop.zoom);
  const ratio = WINDOW_RATIO[photo.orientation];
  const cropSize = box ? fitWindow(box, ratio) : undefined;
  const minZoom = cropSize && media ? Math.max(cropSize.width / media.width, cropSize.height / media.height) : 1;

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => setBox({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className={s.cropper}>
      <div ref={boxRef} className={s.box}>
        {cropSize ? (
          <Cropper
            image={photo.src}
            crop={position}
            zoom={Math.max(zoom, minZoom)}
            minZoom={minZoom}
            maxZoom={Math.max(4, minZoom * 2)}
            aspect={ratio}
            cropSize={cropSize}
            objectFit="contain"
            showGrid
            onMediaLoaded={setMedia}
            onCropChange={setPosition}
            onZoomChange={setZoom}
            onInteractionStart={onTouch}
            onCropComplete={(area, pixels) => onCrop({ position, zoom: Math.max(zoom, minZoom), area, pixels })}
            classes={{ containerClassName: s.container, cropAreaClassName: s.area }}
          />
        ) : null}
      </div>
      <p className={s.hint}>ドラッグで位置、ピンチで大きさを合わせます</p>
    </div>
  );
}
