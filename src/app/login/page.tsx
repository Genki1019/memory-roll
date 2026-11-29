import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/account/SignInForm";
import s from "@/components/account/account.module.css";
import { currentUser } from "@/lib/server/auth";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "ログイン", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await currentUser()) redirect(next);
  return (
    <main className={s.desk}>
      <div className={s.sheet}>
        <p className={s.eyebrow}>MEMORY ROLL</p>
        <h1 className={s.heading}>ようこそ</h1>
        <SignInForm callbackURL={next} lead="メールに届くリンクからログインします。パスワードはいりません。はじめての方は、届いた招待リンクから開いてください。" />
      </div>
    </main>
  );
}
