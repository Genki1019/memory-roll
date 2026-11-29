"use client";

import { useEffect, useReducer, useState } from "react";
import type { Addressee } from "@/lib/server/addressees";
import type { Group, Invite, Member } from "@/lib/server/groups";
import { AddresseeList } from "./AddresseeList";
import { refreshMe, type Me } from "@/lib/stores/me";
import { reloadSavedAlbums } from "@/lib/stores/saved-albums";
import { reloadTrash } from "@/lib/stores/trash";
import { GroupName } from "./GroupName";
import { InviteMaker } from "./InviteMaker";
import { MemberList } from "./MemberList";
import { TwoStep } from "./TwoStep";
import s from "./notebook-page.module.css";
import { api } from "@/lib/routes";
import { request } from "@/lib/api-client";

async function loadGroup(groupId: string, useAddressees: boolean, signal: AbortSignal) {
  try {
    const [m, i, a] = await Promise.all([
      request(api.members(groupId), { signal }),
      request(api.invites(groupId), { signal }),
      useAddressees ? request(api.addressees(groupId), { signal }) : null,
    ]);
    if (!m?.ok || !i?.ok || (useAddressees && !a?.ok)) return null;
    return { members: (await m.json()) as Member[], invites: (await i.json()) as Invite[], addressees: a ? ((await a.json()) as Addressee[]) : [] };
  } catch {
    return null;
  }
}

export function GroupPage({ me, group, onLeft }: { me: Me; group: Group; onLeft: () => void }) {
  const owner = group.role === "owner";
  const [members, setMembers] = useState<Member[] | null>(null);
  const [invites, setInvites] = useState<Invite[] | null>(null);
  const [addressees, setAddressees] = useState<Addressee[] | null>(null);
  const [failed, setFailed] = useState(false);

  const [version, reload] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    const ctrl = new AbortController();
    void loadGroup(group.id, group.useAddressees, ctrl.signal).then((data) => {
      if (ctrl.signal.aborted) return;
      if (!data) return setFailed(true);
      setMembers(data.members);
      setInvites(data.invites);
      setAddressees(data.addressees);
    });
    return () => ctrl.abort();
  }, [group.id, group.useAddressees, version]);

  const remove = async (userId: string, albums?: "keep" | "delete") => {
    const query = albums ? `?albums=${albums}` : "";
    const res = await request(`${api.member(group.id, userId)}${query}`, { method: "DELETE" });
    if (!res?.ok) return false;
    if (userId === me.user.id) {
      await Promise.all([refreshMe(), reloadSavedAlbums(), reloadTrash()]);
      onLeft();
    } else {
      setMembers((list) => list?.filter((m) => m.id !== userId) ?? null);
      void reloadSavedAlbums();
    }
    return true;
  };

  const removeGroup = async () => {
    const res = await request(api.group(group.id), { method: "DELETE" });
    if (!res?.ok) return false;
    await Promise.all([refreshMe(), reloadSavedAlbums(), reloadTrash()]);
    onLeft();
    return true;
  };

  const revoke = async (id: string) => {
    const res = await request(api.invite(group.id, id), { method: "DELETE" });
    if (!res?.ok) return false;
    setInvites((list) => list?.filter((i) => i.id !== id) ?? null);
    return true;
  };

  return (
    <>
      {owner ? <GroupName group={group} /> : <h2 className={s.heading}>{group.name}</h2>}

      <section className={s.section}>
        <h3 className={s.sub}>メンバー</h3>
        {failed ? <p className={s.error}>読み込めませんでした。</p> : null}
        {!members && !failed ? <p className={s.note}>読み込んでいます…</p> : null}
        {members ? <MemberList me={me} group={group} members={members} onRemove={remove} /> : null}
        {owner ? <p className={s.hint}>外された人のアルバムは見えなくなり、30日以内にもう一度参加すれば元に戻ります。</p> : null}
      </section>

      <section className={s.section}>
        <h3 className={s.sub}>招待リンク</h3>
        <InviteMaker group={group} onCreated={reload} />
        {invites && invites.length > 0 ? (
          <ul className={s.lines}>
            {invites.map((i) => (
              <li key={i.id} className={s.line}>
                <span className={s.name}>
                  {i.mine ? "じぶん" : i.createdBy} が作ったリンク
                  <span className={s.meta}>{new Date(i.expiresAt).toLocaleDateString("ja-JP", { month: "numeric", day: "numeric" })} まで</span>
                </span>
                <TwoStep label="取り消す" confirm="本当に取り消す" onConfirm={() => revoke(i.id)} />
              </li>
            ))}
          </ul>
        ) : null}
        {invites?.length === 0 ? <p className={s.hint}>使える招待リンクはありません。</p> : null}
      </section>

      {group.useAddressees ? (
        <section className={s.section}>
          <h3 className={s.sub}>宛名</h3>
          {addressees ? <AddresseeList group={group} list={addressees} onChanged={reload} /> : null}
        </section>
      ) : null}

      {owner ? null : (
        <section className={s.section}>
          <h3 className={s.sub}>グループを抜ける</h3>
          <p className={s.hint}>自分が送ったアルバムを残すか消すかを選べます。残したアルバムは、抜けたあとも同じ人たちが見られます。消したアルバムは30日たつと写真ごと消えます。</p>
          <div className={s.row}>
            <TwoStep label="残して抜ける" confirm="本当に抜ける" onConfirm={() => remove(me.user.id, "keep")} />
            <TwoStep label="消して抜ける" confirm="本当に消す" onConfirm={() => remove(me.user.id, "delete")} />
          </div>
        </section>
      )}

      {owner ? (
        <section className={s.section}>
          <h3 className={s.sub}>グループを消す</h3>
          <p className={s.hint}>このグループと中のアルバムが、メンバー全員の棚から消えます。30日のあいだは元に戻せますが、過ぎると写真もすべて消えます。</p>
          <div className={s.row}>
            <TwoStep label="このグループを消す" confirm="本当に消す" onConfirm={removeGroup} />
          </div>
        </section>
      ) : null}
    </>
  );
}
