"use client";

import { useState } from "react";
import type { Admin } from "@/lib/server/admin";
import s from "./admin-overview-view.module.css";
import { api } from "@/lib/routes";
import { request, sendJson } from "@/lib/api-client";

export function AdminList({ initial, me }: { initial: Admin[]; me: string }) {
  const [admins, setAdmins] = useState(initial);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await sendJson(api.admins, "POST", { email });
    if (!res?.ok) return setError("追加できませんでした。アドレスを確かめてください。");
    setAdmins(await res.json());
    setEmail("");
    setError(null);
  };

  const remove = async (target: string) => {
    const res = await request(api.admin(target), { method: "DELETE" });
    if (!res?.ok) return setError("外せませんでした。");
    setAdmins((list) => list.filter((a) => a.email !== target));
    setError(null);
  };

  return (
    <section className={s.group}>
      <h2 className={s.groupName}>管理者</h2>
      <ul className={s.list}>
        {admins.map((a) => (
          <li key={a.email} className={s.adminRow}>
            <span className={s.mail}>{a.email}</span>
            {a.root ? (
              <span className={s.badge}>設定で固定</span>
            ) : a.email === me ? (
              <span className={s.badge}>じぶん</span>
            ) : (
              <button type="button" className={s.small} onClick={() => remove(a.email)}>
                外す
              </button>
            )}
          </li>
        ))}
      </ul>
      <form className={s.adminForm} onSubmit={add}>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="追加するメールアドレス" className={s.input} />
        <button type="submit" className={s.small}>
          追加
        </button>
      </form>
      {error ? (
        <p className={s.error} role="alert">
          {error}
        </p>
      ) : null}
      <p className={s.note}>管理者は、ここに出ている情報（名前・メール・グループ・招待）を見られます。写真と言葉は管理者にも見えません。</p>
    </section>
  );
}
