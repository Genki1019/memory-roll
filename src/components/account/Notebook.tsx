"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { pageTurn } from "@/lib/motion-tokens";
import { useMe } from "@/lib/stores/me";
import { GroupPage } from "./GroupPage";
import { MePage } from "./MePage";
import { NewGroupPage } from "./NewGroupPage";
import s from "./notebook.module.css";

type Tab = { kind: "me" } | { kind: "group"; id: string } | { kind: "new" };

const sameTab = (a: Tab, b: Tab) => a.kind === b.kind && (a.kind !== "group" || (b.kind === "group" && a.id === b.id));
const keyOf = (t: Tab) => (t.kind === "group" ? t.id : t.kind);

const turn = {
  enter: (dir: number) => (dir < 0 ? { rotateY: -100, opacity: 0.6, zIndex: 2 } : { rotateY: 0, opacity: 1, zIndex: 0 }),
  center: { rotateY: 0, opacity: 1, zIndex: 1 },
  exit: (dir: number) =>
    dir > 0 ? { rotateY: -100, opacity: 0.6, zIndex: 2 } : { rotateY: 0, opacity: 0.99, zIndex: 0, transition: { duration: 0, delay: pageTurn.sec } },
};

export function Notebook() {
  const { me, loaded } = useMe();
  const reduce = useReducedMotion() ?? false;
  const [{ tab, dir }, setTurn] = useState<{ tab: Tab; dir: number }>({ tab: { kind: "me" }, dir: 1 });
  const tabsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    tabsRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [tab]);

  if (!loaded) return <div className={s.book}><p className={s.note}>ひらいています…</p></div>;
  if (!me) return <div className={s.book}><p className={s.note}>ログインしてから開いてください。</p></div>;

  const group = tab.kind === "group" ? me.groups.find((g) => g.id === tab.id) : undefined;
  const tabs: { tab: Tab; label: string }[] = [
    { tab: { kind: "me" }, label: "じぶん" },
    ...me.groups.map((g) => ({ tab: { kind: "group", id: g.id } as Tab, label: g.name })),
    { tab: { kind: "new" }, label: "＋ あたらしく" },
  ];
  const indexOf = (t: Tab) => tabs.findIndex((x) => sameTab(x.tab, t));
  const setTab = (next: Tab) => setTurn({ tab: next, dir: indexOf(next) >= indexOf(tab) ? 1 : -1 });

  return (
    <div className={s.book}>
      <div className={s.leaves}>
        <AnimatePresence initial={false} custom={dir}>
          <motion.div
            key={keyOf(tab)}
            className={s.page}
            custom={dir}
            style={{ transformOrigin: "0% 50%", transformPerspective: 1400 }}
            variants={reduce ? undefined : turn}
            initial={reduce ? { opacity: 0 } : "enter"}
            animate={reduce ? { opacity: 1 } : "center"}
            exit={reduce ? { opacity: 0 } : "exit"}
            transition={{ duration: reduce ? 0 : pageTurn.sec, ease: pageTurn.ease }}
          >
            {tab.kind === "me" ? <MePage me={me} /> : null}
            {tab.kind === "group" && group ? <GroupPage me={me} group={group} onLeft={() => setTab({ kind: "me" })} /> : null}
            {tab.kind === "group" && !group ? <p className={s.note}>このグループは見つかりませんでした。</p> : null}
            {tab.kind === "new" ? <NewGroupPage onCreated={(id) => setTab({ kind: "group", id })} /> : null}
          </motion.div>
        </AnimatePresence>
      </div>
      <nav ref={tabsRef} className={s.tabs} aria-label="アドレス帳のページ">
        {tabs.map((t) => (
          <button key={keyOf(t.tab)} type="button" className={s.tab} aria-current={sameTab(t.tab, tab) ? "page" : undefined} onClick={() => setTab(t.tab)}>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
