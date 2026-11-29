"use client";

import { useState } from "react";
import type { Group } from "@/lib/server/groups";
import { GROUP_NAME_LIMIT } from "@/lib/limits";
import { refreshMe } from "@/lib/stores/me";
import s from "./notebook-page.module.css";
import { api } from "@/lib/routes";
import { sendJson } from "@/lib/api-client";

export function NewGroupPage({ onCreated }: { onCreated: (id: string) => void }) {
  const [name, setName] = useState("");
  const [status, setStatus] = useState<"idle" | "busy" | "error">("idle");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("busy");
    const res = await sendJson(api.groups, "POST", { name });
    if (!res?.ok) return setStatus("error");
    const group = (await res.json()) as Group;
    await refreshMe();
    onCreated(group.id);
  };

  return (
    <>
      <h2 className={s.heading}>あたらしいグループ</h2>
      <form className={s.form} onSubmit={submit}>
        <label className={s.field}>
          <span>グループの名前</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} maxLength={GROUP_NAME_LIMIT} placeholder="家族、サークルなど" className={s.input} />
        </label>
        <div className={s.row}>
          <button type="submit" className={s.primary} disabled={status === "busy"}>
            {status === "busy" ? "作っています…" : "グループを作る"}
          </button>
        </div>
        {status === "error" ? <p className={s.error} role="alert">作れませんでした。もう一度お試しください。</p> : null}
      </form>
    </>
  );
}
