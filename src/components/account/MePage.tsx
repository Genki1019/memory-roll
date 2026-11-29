"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { NAME_LIMIT } from "@/lib/limits";
import { refreshMe, type Me } from "@/lib/stores/me";
import { reloadSavedAlbums } from "@/lib/stores/saved-albums";
import { SignOut } from "./SignOut";
import s from "./notebook-page.module.css";

export function MePage({ me }: { me: Me }) {
  const [name, setName] = useState(me.user.displayName);
  const [status, setStatus] = useState<"idle" | "busy" | "error" | "saved">("idle");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("busy");
    const { error } = await authClient.updateUser({ name: name.trim() });
    if (error) return setStatus("error");
    await Promise.all([refreshMe(), reloadSavedAlbums()]);
    setStatus("saved");
  };

  return (
    <>
      <h2 className={s.heading}>じぶん</h2>
      <form className={s.form} onSubmit={save}>
        <label className={s.field}>
          <span>なまえ（グループのみんなに、この名前で見えます）</span>
          <input required value={name} onChange={(e) => { setName(e.target.value); setStatus("idle"); }} maxLength={NAME_LIMIT} autoComplete="nickname" className={s.input} />
        </label>
        <div className={s.row}>
          <button type="submit" className={s.primary} disabled={status === "busy" || name.trim() === me.user.displayName}>
            {status === "busy" ? "書きかえています…" : status === "saved" ? "書きかえました" : "書きかえる"}
          </button>
        </div>
        {status === "error" ? <p className={s.error} role="alert">書きかえられませんでした。もう一度お試しください。</p> : null}
      </form>
      <dl className={s.facts}>
        <dt>ログインに使うメール</dt>
        <dd>{me.user.email}</dd>
      </dl>
      <SignOut />
    </>
  );
}
