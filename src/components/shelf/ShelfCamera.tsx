"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { routes } from "@/lib/routes";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { InstantCamera } from "@/components/camera/InstantCamera";
import { fade, printOut, spring } from "@/lib/motion-tokens";
import { beginNewDraft, ensureDraftRoom } from "@/lib/stores/draft";
import { cropImage } from "@/lib/crop";
import { addPrints } from "@/lib/stores/prints";
import { cameraActionAt } from "./dial";
import { FullscreenPicker, zoomFromLcd, type ZoomFrom } from "./FullscreenPicker";
import { PhotoCropper } from "./PhotoCropper";
import { PhotoPicker } from "./PhotoPicker";
import { PrintEject } from "./PrintEject";
import { useImportedPhotos, type ImportedPhoto } from "./use-imported-photos";
import s from "./shelf-camera.module.css";
import { useModal } from "@/lib/use-modal";
import { NEW_DRAFT } from "@/lib/draft-mode";

export function ShelfCamera() {
  const [isReturning, setReturning] = useState(false);
  const reduce = useReducedMotion() ?? false;
  const router = useRouter();
  const { photos, current, index, dir, step, keepAll, toggleOrientation, setCrop, importFiles, beginEdit, endEdit, undo, touch } = useImportedPhotos();
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState<ZoomFrom | null>(null);
  const [printing, setPrinting] = useState<ImportedPhoto | null>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const leaveTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(leaveTimer.current), []);
  const transition = reduce ? { duration: 0 } : spring.cameraZoom;

  const openCamera = async () => {
    if (await ensureDraftRoom(NEW_DRAFT)) setOpen(true);
  };

  const pickFiles = () => inputRef.current?.click();

  const expand = () => {
    const lcd = cameraRef.current?.querySelector<HTMLElement>('div[data-part="rear-screen-viewport"]');
    if (!lcd) return;
    beginEdit();
    setZoom(zoomFromLcd(lcd));
  };

  const collapse = () => {
    endEdit();
    setZoom(null);
  };

  const goArrange = async (delayMs: number) => {
    keepAll();
    beginNewDraft();
    const started = Date.now();
    const prints = await Promise.all(
      photos.map(async (p) => {
        const src = await cropImage(p.src, p.crop);
        if (src !== p.src) URL.revokeObjectURL(p.src);
        return { id: p.id, src, orientation: p.orientation };
      }),
    );
    addPrints(prints);
    leaveTimer.current = window.setTimeout(() => router.push(routes.step(NEW_DRAFT, "arrange")), Math.max(0, delayMs - (Date.now() - started)));
  };

  const print = () => {
    if (!current || printing) return;
    router.prefetch(routes.step(NEW_DRAFT, "arrange"));
    if (reduce) void goArrange(0);
    else setPrinting(current);
  };

  const onCameraClick = (e: React.MouseEvent) => {
    if (!open || !cameraRef.current) return;
    const action = cameraActionAt(e, cameraRef.current);
    if (!action) return;
    e.stopPropagation();
    if (action.type === "import") pickFiles();
    if (action.type === "step") step(action.dir);
    if (action.type === "toggleOrientation") toggleOrientation();
    if (action.type === "undo") undo();
  };

  useModal(open, () => setOpen(false));


  return (
    <div className={s.slot}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.heic,.heif"
        multiple
        hidden
        onChange={(e) => {
          void importFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <AnimatePresence>
        {open ? (
          <motion.div
            key="backdrop"
            className={s.backdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.35 }}
            onClick={() => setOpen(false)}
          />
        ) : null}
      </AnimatePresence>

      <motion.div
        ref={cameraRef}
        layout
        className={open ? s.floating : s.docked}
        data-returning={isReturning || undefined}
        transition={transition}
        onLayoutAnimationStart={() => !open && setReturning(true)}
        onLayoutAnimationComplete={() => setReturning(false)}
        onClickCapture={onCameraClick}
      >
        <motion.div className={s.hold} animate={{ y: printing ? printOut.cameraDrop : "0%" }} transition={spring.cameraLift}>
          {printing ? <PrintEject onDone={() => void goArrange(printOut.holdMs)} /> : null}
          <InstantCamera
            className={open ? s.large : s.small}
            view={open ? "back" : "front"}
            onSelect={() => void openCamera()}
            onPrint={print}
            screen={open ? <PhotoPicker photos={photos} index={index} dir={dir} onStep={step} onTap={expand} /> : null}
          />
        </motion.div>
      </motion.div>

      <AnimatePresence>
        {open && !zoom && !printing ? (
          <motion.button
            key="close"
            type="button"
            className={s.close}
            onClick={() => setOpen(false)}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0, transition: { delay: reduce ? 0 : 0.3 } }}
            exit={{ opacity: 0, y: -8, transition: { duration: fade.out } }}
          >
            棚に戻す
          </motion.button>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {zoom ? (
          <FullscreenPicker key="full" from={zoom} transition={transition} reduce={reduce} photo={current} onClose={collapse} onStep={step} onImport={pickFiles}>
            {current ? <PhotoCropper key={`${current.id}-${current.orientation}`} photo={current} onCrop={setCrop} onTouch={touch} /> : null}
          </FullscreenPicker>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
