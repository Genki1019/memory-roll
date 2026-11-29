import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Notebook } from "@/components/account/Notebook";
import s from "@/components/account/account.module.css";
import { currentUser } from "@/lib/server/auth";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "アドレス帳", robots: { index: false } };

export default async function GroupsPage() {
  if (!(await currentUser())) redirect(routes.login(routes.groups));
  return (
    <main className={s.desk}>
      <div className={s.stackCol}>
        <Notebook />
        <Link href={routes.shelf} className={s.ghost}>
          棚にもどる
        </Link>
      </div>
    </main>
  );
}
