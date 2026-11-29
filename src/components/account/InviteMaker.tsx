"use client";

import { useState } from "react";
import type { Group } from "@/lib/server/groups";
import { api, routes } from "@/lib/routes";
import s from "./notebook-page.module.css";
import { request } from "@/lib/api-client";

export function InviteMaker({ group, onCreated }: { group: Group; onCreated: () => void }) {
  const [status, setStatus] = useState<"idle" | "busy" | "error" | "copied" | "shown">("idle");
  const [link, setLink] = useState("");

  const make = async () => {
    setStatus("busy");
    const res = await request(api.invites(group.id), { method: "POST" });
    if (!res?.ok) return setStatus("error");
    const { token } = (await res.json()) as { token: string };
    const url = new URL(routes.join(token), location.origin).toString();
    setLink(url);
    onCreated();
    if (navigator.share) {
      await navigator.share({ title: `${group.name} への招待`, url }).catch(() => undefined);
      return setStatus("shown");
    }
    const copied = await navigator.clipboard?.writeText(url).then(() => true, () => false);
    setStatus(copied ? "copied" : "shown");
  };

  return (
    <div className={s.form}>
      <div className={s.row}>
        <button type="button" className={s.primary} onClick={make} disabled={status === "busy"}>
          {status === "busy" ? "作っています…" : status === "copied" ? "コピーしました" : "招待リンクを作る"}
        </button>
      </div>
      {status === "shown" || status === "copied" ? (
        <input className={s.link} readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label="招待リンク（14日間有効）" />
      ) : null}
      {status === "error" ? <p className={s.error} role="alert">作れませんでした。もう一度お試しください。</p> : null}
    </div>
  );
}
