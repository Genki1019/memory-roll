"use client";

import { useEffect, useState } from "react";
import { confirmTap } from "@/lib/motion-tokens";
import { useModal } from "@/lib/use-modal";
import s from "./notebook-page.module.css";

export function TwoStep({ label, confirm, onConfirm }: { label: string; confirm: string; onConfirm: () => Promise<boolean> }) {
  const [state, setState] = useState<"idle" | "armed" | "busy" | "error">("idle");
  useModal(state === "armed", () => setState("idle"));

  useEffect(() => {
    if (state !== "armed") return;
    const t = window.setTimeout(() => setState("idle"), confirmTap.armedMs);
    return () => window.clearTimeout(t);
  }, [state]);

  const click = async () => {
    if (state === "idle" || state === "error") return setState("armed");
    if (state !== "armed") return;
    setState("busy");
    setState((await onConfirm()) ? "idle" : "error");
  };

  return (
    <button type="button" className={s.danger} data-armed={state === "armed" || undefined} onClick={click} disabled={state === "busy"}>
      {state === "armed" ? confirm : state === "busy" ? "…" : state === "error" ? "できませんでした" : label}
    </button>
  );
}
