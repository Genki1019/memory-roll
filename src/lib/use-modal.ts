import { useEffect, useRef } from "react";

const openModals: symbol[] = [];
let overflowBefore = "";

function lockScroll() {
  const root = document.documentElement;
  overflowBefore = root.style.overflow;
  root.style.overflow = "hidden";
}

function unlockScroll() {
  document.documentElement.style.overflow = overflowBefore;
}

export function useModal(open: boolean, onClose: () => void) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const id = Symbol("modal");
    if (openModals.length === 0) lockScroll();
    openModals.push(id);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || openModals.at(-1) !== id) return;
      e.preventDefault();
      closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      openModals.splice(openModals.indexOf(id), 1);
      if (openModals.length === 0) unlockScroll();
    };
  }, [open]);
}
