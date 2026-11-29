"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { discardAllDrafts, useDrafts } from "@/lib/stores/draft";
import { routes } from "@/lib/routes";
import s from "./notebook-page.module.css";

export function SignOut() {
  const [status, setStatus] = useState<"idle" | "busy" | "error">("idle");
  const drafts = useDrafts();

  const signOut = async () => {
    setStatus("busy");
    const { error } = await authClient.signOut();
    if (error) return setStatus("error");
    await discardAllDrafts();
    window.location.assign(routes.login(routes.shelf));
  };

  return (
    <div className={s.section}>
      <div className={s.row}>
        <button type="button" className={s.small} onClick={signOut} disabled={status === "busy"}>
          {status === "busy" ? "ログアウトしています…" : "ログアウト"}
        </button>
      </div>
      {drafts.length > 0 ? <p className={s.hint}>この端末にある作りかけ（{drafts.length}冊）も消えます。</p> : null}
      {status === "error" ? <p className={s.error} role="alert">ログアウトできませんでした。もう一度お試しください。</p> : null}
    </div>
  );
}
