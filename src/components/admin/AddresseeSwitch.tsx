"use client";

import { useState } from "react";
import { api } from "@/lib/routes";
import { sendJson } from "@/lib/api-client";
import s from "./admin-overview-view.module.css";

export function AddresseeSwitch({ groupId, initial }: { groupId: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [status, setStatus] = useState<"idle" | "busy" | "error">("idle");

  const toggle = async () => {
    setStatus("busy");
    const res = await sendJson(api.adminGroup(groupId), "PATCH", { useAddressees: !on });
    if (!res?.ok) return setStatus("error");
    setOn(!on);
    setStatus("idle");
  };

  return (
    <div className={s.adminRow}>
      <span className={s.meta}>宛名：{on ? "使う（アドレス帳に出ます）" : "使わない"}</span>
      <button type="button" className={s.small} onClick={toggle} disabled={status === "busy"} aria-pressed={on}>
        {status === "busy" ? "…" : on ? "使わない" : "使う"}
      </button>
      {status === "error" ? <span className={s.error} role="alert">切りかえられませんでした</span> : null}
    </div>
  );
}
