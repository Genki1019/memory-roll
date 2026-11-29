"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { loadMe } from "@/lib/stores/me";
import { api, routes } from "@/lib/routes";
import { SignInForm } from "./SignInForm";
import s from "./account.module.css";
import { request } from "@/lib/api-client";

type Load = { state: "loading" } | { state: "invalid" } | { state: "ready"; groupName: string; signedIn: boolean };

export function JoinGroup({ token }: { token: string }) {
  const router = useRouter();
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [status, setStatus] = useState<"idle" | "busy" | "error">("idle");

  useEffect(() => {
    void Promise.all([request(api.inviteToken(token)), loadMe()]).then(async ([res, me]) => {
      if (!res?.ok) return setLoad({ state: "invalid" });
      const { name } = (await res.json()) as { name: string };
      setLoad({ state: "ready", groupName: name, signedIn: me !== null });
    });
  }, [token]);

  const join = async () => {
    setStatus("busy");
    const res = await request(api.inviteToken(token), { method: "POST" });
    if (!res?.ok) return setStatus("error");
    router.push(routes.shelf);
  };

  return (
    <main className={s.desk}>
      <div className={s.sheet}>
        {load.state === "loading" ? <p className={s.text} aria-busy>招待状をひらいています…</p> : null}
        {load.state === "invalid" ? (
          <>
            <h1 className={s.heading}>この招待リンクは使えません</h1>
            <p className={s.text}>期限が切れたか、リンクが途中で切れているかもしれません。送ってくれた人に、もう一度リンクを作ってもらってください。</p>
          </>
        ) : null}
        {load.state === "ready" ? (
          <>
            <p className={s.eyebrow}>招待状</p>
            <h1 className={s.heading}>「{load.groupName}」に招待されています</h1>
            {load.signedIn ? (
              <>
                <p className={s.text}>参加すると、このグループのアルバムを見たり、自分のアルバムを置いたりできます。</p>
                <button type="button" className={s.primary} onClick={join} disabled={status === "busy"}>
                  {status === "busy" ? "参加しています…" : "参加する"}
                </button>
                {status === "error" ? (
                  <p className={s.error} role="alert">
                    参加できませんでした。リンクの期限が切れていないか確かめてください。
                  </p>
                ) : null}
              </>
            ) : (
              <SignInForm callbackURL={routes.join(token)} lead="まずメールでログインします。届いたリンクを押すと、この画面に戻ってきます。" />
            )}
          </>
        ) : null}
      </div>
    </main>
  );
}
