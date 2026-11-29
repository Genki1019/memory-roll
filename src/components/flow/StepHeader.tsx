import Link from "next/link";
import type { ReactNode } from "react";
import { routes, type Step } from "@/lib/routes";
import { LeaveToShelf } from "./LeaveToShelf";
import s from "@/components/album/step.module.css";
import { useDraftMode } from "@/lib/draft-mode";

const STEPS: Record<Step, { label: string; title: string; prev?: { step: Step; label: string } }> = {
  arrange: { label: "STEP 2", title: "アルバムに並べる" },
  write: { label: "STEP 3", title: "ことばを添える", prev: { step: "arrange", label: "並べる" } },
  confirm: { label: "STEP 4", title: "たしかめる", prev: { step: "write", label: "ことば" } },
};

type Props = { step: Step; empty: boolean; next: ReactNode };

export function StepHeader({ step, empty, next }: Props) {
  const { label, title, prev } = STEPS[step];
  const mode = useDraftMode();
  return (
    <header className={s.header}>
      <div className={s.start}>
        <LeaveToShelf className={s.back} empty={empty} />
        {prev ? (
          <Link href={routes.step(mode, prev.step)} className={s.prev} aria-label={`前のステップ（${prev.label}）へ`}>
            <span aria-hidden>‹</span>
            {prev.label}
          </Link>
        ) : null}
      </div>
      <div className={s.titles}>
        <span className={s.label}>{label}</span>
        <h1 className={s.title}>{title}</h1>
      </div>
      <div className={s.end}>{next}</div>
    </header>
  );
}

export function NextStep({ href, label, disabled }: { href: string; label: string; disabled?: boolean }) {
  return (
    <Link href={href} className={s.next} aria-disabled={disabled || undefined}>
      {label}
      <span aria-hidden>›</span>
    </Link>
  );
}
