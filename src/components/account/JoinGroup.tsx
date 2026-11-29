"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { loadMe, refreshMe } from "@/lib/stores/me";
import { reloadSavedAlbums } from "@/lib/stores/saved-albums";
import { api, routes } from "@/lib/routes";
import { SignInForm } from "./SignInForm";
import s from "./account.module.css";
import { request } from "@/lib/api-client";

type Load = { state: "loading" } | { state: "invalid" } | { state: "ready"; groupName: string; name: string; signedIn: boolean };

const COPY = {
  invite: {
    url: api.inviteToken,
    back: routes.join,
    opening: "招待状をひらいています…",
    invalid: "この招待リンクは使えません",
    invalidText: "期限が切れたか、リンクが途中で切れているかもしれません。送ってくれた人に、もう一度リンクを作ってもらってください。",
    eyebrow: "招待状",
    heading: (l: { groupName: string }) => `「${l.groupName}」に招待されています`,
    text: "参加すると、このグループのアルバムを見たり、自分のアルバムを置いたりできます。",
    action: "参加する",
    busy: "参加しています…",
  },
  gift: {
    url: api.giftToken,
    back: routes.gift,
    opening: "封をあけています…",
    invalid: "このリンクは使えません",
    invalidText: "もう受け取ったか、期限が切れたかもしれません。送ってくれた人に、もう一度リンクを作ってもらってください。",
    eyebrow: "とどけもの",
    heading: (l: { name: string }) => `${l.name} へ、アルバムが届いています`,
    text: "受け取ると「{group}」に入り、あなた宛てのアルバムが棚に並びます。このリンクは一度だけ使えます。",
    action: "受け取る",
    busy: "受け取っています…",
  },
} as const;

export function JoinGroup({ token, kind = "invite" }: { token: string; kind?: keyof typeof COPY }) {
  const c = COPY[kind];
  const router = useRouter();
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [status, setStatus] = useState<"idle" | "busy" | "error">("idle");

  useEffect(() => {
    void Promise.all([request(c.url(token)), loadMe()]).then(async ([res, me]) => {
      if (!res?.ok) return setLoad({ state: "invalid" });
      const body = (await res.json()) as { name: string; groupName?: string };
      setLoad({ state: "ready", groupName: body.groupName ?? body.name, name: body.name, signedIn: me !== null });
    });
  }, [token, c]);

  const join = async () => {
    setStatus("busy");
    const res = await request(c.url(token), { method: "POST" });
    if (res?.ok) await Promise.all([refreshMe(), reloadSavedAlbums()]);
    if (!res?.ok) return setStatus("error");
    router.push(routes.shelf);
  };

  return (
    <main className={s.desk}>
      <div className={s.sheet}>
        {load.state === "loading" ? <p className={s.text} aria-busy>{c.opening}</p> : null}
        {load.state === "invalid" ? (
          <>
            <h1 className={s.heading}>{c.invalid}</h1>
            <p className={s.text}>{c.invalidText}</p>
          </>
        ) : null}
        {load.state === "ready" ? (
          <>
            <p className={s.eyebrow}>{c.eyebrow}</p>
            <h1 className={s.heading}>{c.heading(load)}</h1>
            {load.signedIn ? (
              <>
                <p className={s.text}>{c.text.replace("{group}", load.groupName)}</p>
                <button type="button" className={s.primary} onClick={join} disabled={status === "busy"}>
                  {status === "busy" ? c.busy : c.action}
                </button>
                {status === "error" ? (
                  <p className={s.error} role="alert">
                    うまくいきませんでした。リンクの期限が切れていないか確かめてください。
                  </p>
                ) : null}
              </>
            ) : (
              <SignInForm callbackURL={c.back(token)} lead="まずメールでログインします。届いたリンクを押すと、この画面に戻ってきます。" />
            )}
          </>
        ) : null}
      </div>
    </main>
  );
}
