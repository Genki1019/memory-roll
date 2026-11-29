"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { daysUntil } from "@/lib/days";
import { scatter, spring } from "@/lib/motion-tokens";
import { restoreFromTrash, type Trash } from "@/lib/stores/trash";
import s from "./trash-floor.module.css";

type Scrap = { kind: "album" | "group"; id: string; title: string; note: string; purgeAt: string; tone?: number };

const tilts = [-7, 5, -3, 8, -5, 3, -9, 6];

export function TrashFloor({ trash }: { trash: Trash }) {
  const reduce = useReducedMotion() ?? false;
  const [lifted, setLifted] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const scraps: Scrap[] = [
    ...trash.albums.map((a) => ({ kind: "album" as const, id: a.id, title: a.title, note: "アルバム", purgeAt: a.purgeAt, tone: a.tone })),
    ...trash.groups.map((g) => ({ kind: "group" as const, id: g.id, title: g.name, note: "グループ", purgeAt: g.purgeAt })),
  ];

  const pickUp = async (scrap: Scrap) => {
    setBusy(true);
    const ok = await restoreFromTrash(scrap.kind, scrap.id);
    setBusy(false);
    setFailed(!ok);
    if (ok) setLifted(null);
  };

  return (
    <div className={s.floor}>
      <p className={s.lead}>{scraps.length > 0 ? "拾い上げると棚に戻ります。30日たつと、写真ごと消えます。" : "くずかごはからっぽです。"}</p>
      <ul className={s.scatter}>
        <AnimatePresence>
          {scraps.map((scrap, i) => {
            const isLifted = lifted === `${scrap.kind}:${scrap.id}`;
            return (
              <motion.li
                key={`${scrap.kind}:${scrap.id}`}
                className={s.slot}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: -80, rotate: tilts[i % tilts.length] * 3 }}
                animate={reduce ? { opacity: 1 } : { opacity: 1, y: isLifted ? -14 : 0, rotate: isLifted ? 0 : tilts[i % tilts.length], scale: isLifted ? 1.06 : 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, y: -160, rotate: 0, scale: 0.9 }}
                transition={reduce ? { duration: 0 } : { ...spring.cameraLift, delay: isLifted ? 0 : i * scatter.stagger }}
              >
                <button
                  type="button"
                  className={scrap.kind === "album" ? s.book : s.card}
                  style={scrap.tone ? { background: `var(--c-album-${scrap.tone})` } : undefined}
                  data-lifted={isLifted || undefined}
                  onClick={() => setLifted(isLifted ? null : `${scrap.kind}:${scrap.id}`)}
                  aria-expanded={isLifted}
                >
                  <span className={s.kind}>{scrap.note}</span>
                  <span className={s.title}>{scrap.title}</span>
                  <span className={s.days}>あと{daysUntil(scrap.purgeAt)}日</span>
                </button>
                {isLifted ? (
                  <button type="button" className={s.pick} disabled={busy} onClick={() => void pickUp(scrap)}>
                    {busy ? "もどしています…" : "棚にもどす"}
                  </button>
                ) : null}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      {failed ? (
        <p className={s.error} role="alert">
          もどせませんでした。少し待ってからもう一度お試しください。
        </p>
      ) : null}
    </div>
  );
}
