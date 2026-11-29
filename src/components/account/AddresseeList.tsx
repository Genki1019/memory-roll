"use client";

import { useState } from "react";
import type { Addressee } from "@/lib/server/addressees";
import type { Group } from "@/lib/server/groups";
import { NAME_LIMIT } from "@/lib/limits";
import { api } from "@/lib/routes";
import { request, sendJson } from "@/lib/api-client";
import { TwoStep } from "./TwoStep";
import s from "./notebook-page.module.css";

export function AddresseeList({ group, list, onChanged }: { group: Group; list: Addressee[]; onChanged: () => void }) {
  const [name, setName] = useState("");
  const [status, setStatus] = useState<"idle" | "busy" | "error">("idle");

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("busy");
    const res = await sendJson(api.addressees(group.id), "POST", { name });
    if (!res?.ok) return setStatus("error");
    setName("");
    setStatus("idle");
    onChanged();
  };

  const remove = async (id: string) => {
    const res = await request(api.addressee(group.id, id), { method: "DELETE" });
    if (!res?.ok) return false;
    onChanged();
    return true;
  };

  return (
    <>
      <p className={s.hint}>まだ参加していない人の宛名です。宛名に送ったアルバムは、あなたと、受け取った本人だけが見られます。本人に渡す受け取りリンクは、管理者が作ります。受け取ると宛名は消えます。</p>
      {list.length > 0 ? (
        <ul className={s.lines}>
          {list.map((a) => (
            <li key={a.id} className={s.line}>
              <span className={s.name}>
                {a.name}
                <span className={s.meta}>{a.mine ? "じぶん" : a.createdBy} が作った宛名</span>
              </span>
              {a.mine || group.role === "owner" ? <TwoStep label="消す" confirm="本当に消す" onConfirm={() => remove(a.id)} /> : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className={s.hint}>宛名はまだありません。</p>
      )}
      <form className={s.form} onSubmit={add}>
        <label className={s.field}>
          <span>宛名</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_LIMIT} placeholder="例：〇〇さん" className={s.input} />
        </label>
        <div className={s.row}>
          <button type="submit" className={s.small} disabled={status === "busy" || name.trim() === ""}>
            {status === "busy" ? "作っています…" : "宛名を作る"}
          </button>
        </div>
        {status === "error" ? <p className={s.error} role="alert">作れませんでした。もう一度お試しください。</p> : null}
      </form>
    </>
  );
}
