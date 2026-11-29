"use client";

import { useState } from "react";
import type { AdminOverview } from "@/lib/server/admin";
import { api, routes } from "@/lib/routes";
import { request } from "@/lib/api-client";
import s from "./admin-overview-view.module.css";

type Addressee = AdminOverview["groups"][number]["addressees"][number];

const day = (iso: string) => iso.slice(0, 10);

export function GiftLink({ addressee }: { addressee: Addressee }) {
  const [expiresAt, setExpiresAt] = useState(addressee.linkExpiresAt);
  const [link, setLink] = useState("");
  const [status, setStatus] = useState<"idle" | "busy" | "copied" | "error">("idle");

  const make = async () => {
    setStatus("busy");
    const res = await request(api.addresseeLink(addressee.id), { method: "POST" });
    if (!res?.ok) return setStatus("error");
    const body = (await res.json()) as { token: string; expiresAt: string };
    const url = new URL(routes.gift(body.token), location.origin).toString();
    setLink(url);
    setExpiresAt(body.expiresAt);
    const copied = await navigator.clipboard?.writeText(url).then(() => true, () => false);
    setStatus(copied ? "copied" : "idle");
  };

  const revoke = async () => {
    setStatus("busy");
    const res = await request(api.addresseeLink(addressee.id), { method: "DELETE" });
    if (!res?.ok) return setStatus("error");
    setLink("");
    setExpiresAt(null);
    setStatus("idle");
  };

  return (
    <li className={s.giftRow}>
      <div className={s.adminRow}>
        <span>
          {addressee.name}
          <span className={s.meta}>
            {" "}
            {addressee.createdBy} が作成・{expiresAt ? `リンクは${day(expiresAt)}まで` : "リンクなし"}
          </span>
        </span>
        <span className={s.adminRow}>
          <button type="button" className={s.small} onClick={make} disabled={status === "busy"}>
            {status === "busy" ? "…" : status === "copied" ? "コピーしました" : expiresAt ? "作りなおす" : "リンクを作る"}
          </button>
          {expiresAt ? (
            <button type="button" className={s.small} onClick={revoke} disabled={status === "busy"}>
              取り消す
            </button>
          ) : null}
        </span>
      </div>
      {link ? <input className={s.input} readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label={`${addressee.name} の受け取りリンク（一度だけ使えます）`} /> : null}
      {status === "error" ? <p className={s.error} role="alert">うまくいきませんでした。もう一度お試しください。</p> : null}
    </li>
  );
}
