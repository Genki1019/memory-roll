"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { NAME_LIMIT } from "@/lib/limits";
import s from "./account.module.css";

type Status = "idle" | "sending" | "sent" | "error";

export function SignInForm({ callbackURL, lead }: { callbackURL: string; lead: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    const { error } = await authClient.signIn.magicLink({ email: email.trim(), name: name.trim() || undefined, callbackURL });
    setStatus(error ? "error" : "sent");
  };

  if (status === "sent") {
    return (
      <div className={s.card}>
        <p className={s.title}>メールを送りました</p>
        <p className={s.text}>{email} に届いたリンクを押すと、続きから始まります。リンクの有効期限は15分です。</p>
      </div>
    );
  }

  return (
    <form className={s.card} onSubmit={submit}>
      <p className={s.text}>{lead}</p>
      <label className={s.field}>
        <span>なまえ（はじめての方だけ。みんなに見えます）</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_LIMIT} autoComplete="nickname" className={s.input} />
      </label>
      <label className={s.field}>
        <span>メールアドレス</span>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" className={s.input} />
      </label>
      <button type="submit" className={s.primary} disabled={status === "sending"}>
        {status === "sending" ? "送っています…" : "ログインのリンクを送る"}
      </button>
      {status === "error" ? (
        <p className={s.error} role="alert">
          送れませんでした。少し待ってからもう一度お試しください。
        </p>
      ) : null}
    </form>
  );
}
