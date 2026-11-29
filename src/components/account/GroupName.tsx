"use client";

import { useState } from "react";
import type { Group } from "@/lib/server/groups";
import { GROUP_NAME_LIMIT } from "@/lib/limits";
import { refreshMe } from "@/lib/stores/me";
import s from "./notebook-page.module.css";
import { api } from "@/lib/routes";
import { sendJson } from "@/lib/api-client";

export function GroupName({ group }: { group: Group }) {
  const [name, setName] = useState(group.name);
  const [status, setStatus] = useState<"idle" | "busy" | "error">("idle");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("busy");
    const res = await sendJson(api.group(group.id), "PATCH", { name });
    if (!res?.ok) return setStatus("error");
    await refreshMe();
    setStatus("idle");
  };

  return (
    <form className={s.titleForm} onSubmit={save}>
      <label className={s.field}>
        <span>グループの名前</span>
        <input required value={name} onChange={(e) => setName(e.target.value)} maxLength={GROUP_NAME_LIMIT} className={`${s.input} ${s.titleInput}`} />
      </label>
      {name.trim() !== group.name ? (
        <button type="submit" className={s.small} disabled={status === "busy"}>
          {status === "busy" ? "書きかえています…" : "書きかえる"}
        </button>
      ) : null}
      {status === "error" ? <p className={s.error} role="alert">書きかえられませんでした。</p> : null}
    </form>
  );
}
