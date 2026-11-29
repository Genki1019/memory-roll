"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ShelfAlbum } from "@/lib/album-types";
import type { Me } from "@/lib/stores/me";
import { setOpenedAlbum } from "@/lib/stores/opened-album";
import { routes } from "@/lib/routes";
import { loadSavedAlbums, useSavedAlbums } from "@/lib/stores/saved-albums";
import type { Group, Member } from "@/lib/server/groups";
import { TwoStep } from "./TwoStep";
import nb from "./notebook-page.module.css";
import s from "./member-list.module.css";

type Props = { me: Me; group: Group; members: Member[]; onRemove: (userId: string) => Promise<boolean> };

const normalize = (v: string) => v.normalize("NFKC").toLowerCase().trim();

function AlbumRow({ label, albums }: { label: string; albums: ShelfAlbum[] }) {
  return (
    <div className={s.albums}>
      <span className={nb.meta}>
        {label} {albums.length}
      </span>
      {albums.length > 0 ? (
        <ul className={s.strip}>
          {albums.map((a) => (
            <li key={a.id}>
              <Link href={routes.album(a.id)} className={s.mini} style={{ background: `var(--c-album-${a.tone})` }} onClick={() => setOpenedAlbum(a)}>
                <span className={s.miniTitle}>{a.title}</span>
                <span className={s.miniMeta}>{a.source?.audience === "people" ? "あなたと" : "みんなへ"}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function MemberList({ me, group, members, onRemove }: Props) {
  const albums = useSavedAlbums();
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const owner = group.role === "owner";
  const q = normalize(query);
  const shown = q ? members.filter((m) => normalize(m.displayName).includes(q)) : members;
  const inGroup = albums.filter((a) => a.source?.groupId === group.id);

  useEffect(() => {
    void loadSavedAlbums();
  }, []);

  const sentTo = (m: Member) => inGroup.filter((a) => a.source?.ownerId === me.user.id && (a.source.audience === "group" || a.source.to.includes(m.id)));
  const receivedFrom = (m: Member) => inGroup.filter((a) => a.source?.ownerId === m.id);

  return (
    <>
      <label className={s.search}>
        <span className={s.searchLabel}>さがす</span>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="なまえ" enterKeyHint="search" />
      </label>
      {q && shown.length === 0 ? <p className={nb.note}>「{query}」に当てはまる人はいません。</p> : null}
      <ul className={nb.lines}>
        {shown.map((m) => {
          const isMe = m.id === me.user.id;
          const isOpen = openId === m.id && !isMe;
          const sent = isMe ? [] : sentTo(m);
          const received = isMe ? [] : receivedFrom(m);
          return (
            <li key={m.id} className={s.member}>
              <div className={nb.line}>
                <button type="button" className={s.who} onClick={() => !isMe && setOpenId(isOpen ? null : m.id)} aria-expanded={isMe ? undefined : isOpen} disabled={isMe}>
                  <span className={nb.name}>
                    {m.displayName}
                    {isMe ? <span className={nb.badge}>じぶん</span> : null}
                    {m.role === "owner" ? <span className={nb.badge}>つくった人</span> : null}
                  </span>
                  {!isMe ? (
                    <span className={nb.meta}>
                      わたした {sent.length}・とどいた {received.length}
                    </span>
                  ) : null}
                </button>
                {m.role !== "owner" && !isMe && owner ? (
                  <TwoStep label="外す" confirm="本当に外す" onConfirm={() => onRemove(m.id)} />
                ) : null}
              </div>
              {isOpen ? (
                <div className={s.detail}>
                  <AlbumRow label="わたした" albums={sent} />
                  <AlbumRow label="とどいた" albums={received} />
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </>
  );
}
