import type { Divider } from "@/lib/album-types";
import album from "./album.module.css";
import s from "./divider-card.module.css";

export function DividerCard({ divider }: { divider: Divider }) {
  return (
    <div
      className={s.divider}
      style={{ rotate: `${divider.tilt}deg`, ...(divider.tone ? { "--c-divider": `var(--c-album-${divider.tone})` } : {}) } as React.CSSProperties}
    >
      <div className={s.dividerBody}>
        <span className={s.dividerLabel}>{divider.label}</span>
        <span className={s.dividerRule} aria-hidden />
        <span className={`${album.hand} ${s.dividerTitle}`}>{divider.title}</span>
        {divider.period ? <span className={s.dividerPeriod}>{divider.period}</span> : null}
      </div>
    </div>
  );
}
