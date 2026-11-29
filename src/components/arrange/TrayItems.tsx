"use client";

import { useDroppable } from "@dnd-kit/core";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { ReactNode } from "react";
import type { Print } from "@/lib/stores/prints";
import s from "./print-tray.module.css";

export function TrayCheki({ print }: { print: Print }) {
  return (
    <div className={s.cheki} data-orientation={print.orientation}>
      <div className={s.card}>
        <div className={s.photo}>
          <img src={print.src} alt="" draggable={false} />
        </div>
      </div>
    </div>
  );
}

export function TraySection({ chapter }: { chapter: number }) {
  return (
    <div className={s.section}>
      <span className={s.sectionLabel}>CHAPTER</span>
      <span className={s.sectionNumber}>{String(chapter).padStart(2, "0")}</span>
    </div>
  );
}

export function SortableItem({ id, label, className, children }: { id: string; label: string; className: string; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      className={className}
      data-dragging={isDragging || undefined}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      aria-label={label}
      {...attributes}
      {...listeners}
    >
      {children}
    </div>
  );
}

export function Zone({ id, className, children, ...rest }: { id: string; className: string; children: ReactNode } & Record<`data-${string}`, unknown>) {
  const { setNodeRef } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className={className} {...rest}>
      {children}
    </div>
  );
}
