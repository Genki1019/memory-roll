"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import type { Addressee } from "@/lib/server/addressees";
import type { Member } from "@/lib/server/groups";
import { useMe } from "@/lib/stores/me";
import { spring } from "@/lib/motion-tokens";
import { api, routes } from "@/lib/routes";
import type { SendTo } from "@/lib/stores/words";
import s from "./send-sheet.module.css";
import { useModal } from "@/lib/use-modal";
import { copyOf, sendsGroup, type DraftMode } from "@/lib/draft-mode";
import { request } from "@/lib/api-client";

type Props = {
  value: SendTo;
  mode: DraftMode;
  busy: boolean;
  failed: boolean;
  onChange: (next: SendTo) => void;
  onSend: () => void;
  onClose: () => void;
};

export function SendSheet({ value, mode, busy, failed, onChange, onSend, onClose }: Props) {
  const copy = copyOf(mode);
  useModal(true, onClose);
  const reduce = useReducedMotion() ?? false;
  const { me, loaded } = useMe();
  const groups = me?.groups ?? [];
  const groupId = value.groupId && groups.some((g) => g.id === value.groupId) ? value.groupId : (groups[0]?.id ?? null);
  const [members, setMembers] = useState<{ groupId: string; list: Member[]; addressees: Addressee[] } | "error" | null>(null);

  useEffect(() => {
    if (groupId && groupId !== value.groupId) onChange({ groupId, audience: value.audience, to: [] });
  }, [groupId, value, onChange]);

  const useAddressees = groups.find((g) => g.id === groupId)?.useAddressees ?? false;

  useEffect(() => {
    if (!groupId) return;
    let alive = true;
    const json = <T,>(r: Response | null) => (r?.ok ? (r.json() as Promise<T>) : Promise.reject());
    void Promise.all([request(api.members(groupId)).then(json<Member[]>), useAddressees ? request(api.addressees(groupId)).then(json<Addressee[]>) : []])
      .then(([list, addressees]) => alive && setMembers({ groupId, list, addressees }))
      .catch(() => alive && setMembers("error"));
    return () => {
      alive = false;
    };
  }, [groupId, useAddressees]);

  const others = members && members !== "error" && members.groupId === groupId ? members.list.filter((m) => m.id !== me?.user.id) : null;
  const addressees = members && members !== "error" && members.groupId === groupId ? members.addressees : [];
  const toggle = (id: string) =>
    onChange({ ...value, to: value.to.includes(id) ? value.to.filter((t) => t !== id) : [...value.to, id] });
  const ready = groupId !== null && (value.audience === "group" || value.to.length > 0);

  return (
    <motion.div className={s.scrim} onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.2 }}>
      <motion.div
        className={s.sheet}
        role="dialog"
        aria-modal
        aria-labelledby="send-title"
        onClick={(e) => e.stopPropagation()}
        initial={reduce ? { opacity: 0 } : { y: "100%" }}
        animate={reduce ? { opacity: 1 } : { y: 0 }}
        exit={reduce ? { opacity: 0 } : { y: "100%" }}
        transition={reduce ? { duration: 0 } : spring.cameraLift}
      >
        <p id="send-title" className={s.title}>
          だれに送る？
        </p>

        {!loaded ? <p className={s.note}>読み込んでいます…</p> : null}

        {loaded && groups.length === 0 ? (
          <p className={s.note}>
            送る先のグループがありません。<Link href={routes.groups}>グループを作る</Link>
          </p>
        ) : null}

        {groupId && groups.length > 1 && sendsGroup(mode) ? (
          <div className={s.block}>
            <span className={s.label}>グループ</span>
            <div className={s.chips}>
              {groups.map((g) => (
                <button key={g.id} type="button" className={s.chip} aria-pressed={g.id === groupId} onClick={() => onChange({ groupId: g.id, audience: value.audience, to: [] })}>
                  {g.name}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {groupId ? (
          <div className={s.block}>
            <span className={s.label}>{groups.find((g) => g.id === groupId)?.name} の</span>
            <div className={s.choices}>
              <button type="button" className={s.choice} aria-pressed={value.audience === "group"} onClick={() => onChange({ ...value, groupId, audience: "group" })}>
                <span className={s.choiceTitle}>みんなへ</span>
                <span className={s.choiceText}>あとから入った人も見られます</span>
              </button>
              <button type="button" className={s.choice} aria-pressed={value.audience === "people"} onClick={() => onChange({ ...value, groupId, audience: "people" })}>
                <span className={s.choiceTitle}>えらんだ人へ</span>
                <span className={s.choiceText}>あなたと、えらんだ人だけが見られます</span>
              </button>
            </div>
          </div>
        ) : null}

        {groupId && value.audience === "people" ? (
          <div className={s.block}>
            {members === "error" ? <p className={s.error}>メンバーを読み込めませんでした。</p> : null}
            {others === null && members !== "error" ? <p className={s.note}>メンバーを読み込んでいます…</p> : null}
            {others?.length === 0 && addressees.length === 0 ? <p className={s.note}>まだほかのメンバーがいません。招待リンクを送ってみてください。</p> : null}
            {others && others.length > 0 ? (
              <div className={s.chips}>
                {others.map((m) => (
                  <button key={m.id} type="button" className={s.chip} aria-pressed={value.to.includes(m.id)} onClick={() => toggle(m.id)}>
                    {m.displayName}
                  </button>
                ))}
              </div>
            ) : null}
            {addressees.length > 0 ? (
              <>
                <span className={s.label}>宛名（まだ参加していない人）</span>
                <div className={s.chips}>
                  {addressees.map((a) => (
                    <button key={a.id} type="button" className={s.chip} aria-pressed={value.to.includes(a.id)} onClick={() => toggle(a.id)}>
                      {a.name}
                    </button>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        ) : null}

        {failed ? (
          <p className={s.error} role="alert">
            送れませんでした。もう一度お試しください。
          </p>
        ) : null}

        <div className={s.foot}>
          <button type="button" className={s.ghost} onClick={onClose}>
            もどる
          </button>
          <button type="button" className={s.primary} onClick={onSend} disabled={!ready || busy}>
            {busy ? copy.sending : copy.send}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
