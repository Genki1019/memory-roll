import type { AdminOverview } from "@/lib/server/admin";
import page from "@/components/account/account.module.css";
import { AdminList } from "./AdminList";
import { AddresseeSwitch } from "./AddresseeSwitch";
import { GiftLink } from "./GiftLink";
import s from "./admin-overview-view.module.css";

const day = (iso: string) => iso.slice(0, 10);

export function AdminOverviewView({ overview, me }: { overview: AdminOverview; me: string }) {
  return (
    <main className={page.desk}>
      <div className={s.sheet}>
        <h1 className={s.heading}>管理</h1>
        <p className={s.note}>写真と言葉はここには出ません。</p>
        <AdminList initial={overview.admins} me={me} />
        {overview.groups.map((g) => (
          <section key={g.id} className={s.group}>
            <h2 className={s.groupName}>
              {g.name}
              <span className={s.meta}>{g.members.length}人</span>
            </h2>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>なまえ</th>
                  <th>メール</th>
                  <th>参加</th>
                </tr>
              </thead>
              <tbody>
                {g.members.map((m) => (
                  <tr key={m.userId}>
                    <td>
                      {m.name}
                      {m.role === "owner" ? <span className={s.badge}>作成者</span> : null}
                    </td>
                    <td className={s.mail}>{m.email}</td>
                    <td>{day(m.joinedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={s.meta}>
              有効な招待リンク {g.invites.length}本
              {g.invites.map((i, n) => (
                <span key={n}>
                  {" "}
                  ・{i.createdBy}（{day(i.expiresAt)}まで）
                </span>
              ))}
            </p>
            <AddresseeSwitch groupId={g.id} initial={g.useAddressees} />
            {g.addressees.length > 0 ? (
              <>
                <h3 className={s.meta}>宛名と受け取りリンク（一度だけ使えます。本人にだけ送ってください）</h3>
                <ul className={s.list}>
                  {g.addressees.map((d) => (
                    <GiftLink key={d.id} addressee={d} />
                  ))}
                </ul>
              </>
            ) : null}
          </section>
        ))}
        {overview.loners.length > 0 ? (
          <section className={s.group}>
            <h2 className={s.groupName}>どのグループにも入っていない人</h2>
            <ul className={s.list}>
              {overview.loners.map((u) => (
                <li key={u.userId}>
                  {u.name} <span className={s.mail}>{u.email}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </main>
  );
}
