import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { albumForm, as, createUser, db, env, params, photoKeys, request, setEnv, startPlatform, stopPlatform, withLength } from "./harness";
import * as albums from "@/app/api/albums/route";
import * as album from "@/app/api/albums/[id]/route";
import * as albumTrash from "@/app/api/albums/trash/route";
import * as albumRestore from "@/app/api/albums/[id]/restore/route";
import * as groups from "@/app/api/groups/route";
import * as group from "@/app/api/groups/[id]/route";
import * as groupTrash from "@/app/api/groups/trash/route";
import * as groupRestore from "@/app/api/groups/[id]/restore/route";
import * as member from "@/app/api/groups/[id]/members/[userId]/route";
import * as invites from "@/app/api/groups/[id]/invites/route";
import * as invite from "@/app/api/invites/[token]/route";
import * as adminRoute from "@/app/api/admin/route";
import * as admins from "@/app/api/admin/admins/route";
import * as adminOne from "@/app/api/admin/admins/[email]/route";
import { DAY_MS as DAY } from "@/lib/days";
import { purgeExpired } from "@/lib/server/purge";
import type { User } from "@/lib/server/auth";
import type { SavedAlbum } from "@/lib/saved-album";

let owner: User;
let friend: User;

const newGroup = async (name: string) => (await (await as(owner, () => groups.POST(request("POST", "/api/groups", { name })))).json()).id as string;
async function join(who: User, gid: string) {
  const { token } = await (await as(owner, () => invites.POST(request("POST", `/api/groups/${gid}/invites`), params({ id: gid })))).json();
  await as(who, () => invite.POST(request("POST", `/api/invites/${token}`), params({ token })));
}
async function post(who: User, gid: string) {
  const res = await as(who, async () => albums.POST(await withLength(request("POST", "/api/albums", albumForm(gid, { kind: "group" })))));
  return (await res.json()) as SavedAlbum;
}
const view = (who: User, id: string) => as(who, async () => (await album.GET(request("GET", `/api/albums/${id}`), params({ id }))).status);
const remove = (id: string) => as(owner, () => album.DELETE(request("DELETE", `/api/albums/${id}`), params({ id })));
const later = (days: number) => Date.now() + days * DAY;

beforeAll(async () => {
  await startPlatform();
  owner = await createUser("ハル");
  friend = await createUser("ナツ");
});

afterAll(stopPlatform);

describe("アルバムのゴミ箱", () => {
  it("消したアルバムは送り主のゴミ箱に出て、戻すと元どおり見える", async () => {
    const gid = await newGroup("家族");
    await join(friend, gid);
    const a = await post(owner, gid);
    await remove(a.id);
    const trash = await (await as(owner, () => albumTrash.GET(request("GET", "/api/albums/trash")))).json();
    expect(trash).toEqual([expect.objectContaining({ id: a.id, title: "夏の思い出", groupId: gid })]);
    expect(Date.parse(trash[0].purgeAt) - Date.parse(trash[0].deletedAt)).toBe(30 * DAY);
    expect((await as(owner, () => albumRestore.POST(request("POST", `/api/albums/${a.id}/restore`), params({ id: a.id })))).status).toBe(200);
    expect(await view(friend, a.id)).toBe(200);
  });

  it("他人のゴミ箱は見えず、戻せない", async () => {
    const gid = await newGroup("家族2");
    await join(friend, gid);
    const a = await post(owner, gid);
    await remove(a.id);
    expect(await (await as(friend, () => albumTrash.GET(request("GET", "/api/albums/trash")))).json()).toEqual([]);
    expect((await as(friend, () => albumRestore.POST(request("POST", `/api/albums/${a.id}/restore`), params({ id: a.id })))).status).toBe(404);
  });

  it("30日たつと写真ごと消え、それより前は残る", async () => {
    const gid = await newGroup("家族3");
    const a = await post(owner, gid);
    await remove(a.id);
    await purgeExpired(env(), later(29));
    expect(await photoKeys(a.id)).toHaveLength(1);
    await purgeExpired(env(), later(31));
    expect(await photoKeys(a.id)).toEqual([]);
    expect(await db().prepare("SELECT 1 FROM albums WHERE id = ?").bind(a.id).first()).toBeNull();
  });
});

describe("グループのゴミ箱", () => {
  it("消したグループは作成者のゴミ箱に出て、戻すとアルバムも見える", async () => {
    const gid = await newGroup("戻すグループ");
    await join(friend, gid);
    const a = await post(friend, gid);
    await as(owner, () => group.DELETE(request("DELETE", `/api/groups/${gid}`), params({ id: gid })));
    expect(await view(friend, a.id)).toBe(404);
    expect(await (await as(friend, () => groupTrash.GET(request("GET", "/api/groups/trash")))).json()).toEqual([]);
    const trash = await (await as(owner, () => groupTrash.GET(request("GET", "/api/groups/trash")))).json();
    expect(trash.map((g: { id: string }) => g.id)).toContain(gid);
    expect((await as(friend, () => groupRestore.POST(request("POST", `/api/groups/${gid}/restore`), params({ id: gid })))).status).toBe(404);
    expect((await as(owner, () => groupRestore.POST(request("POST", `/api/groups/${gid}/restore`), params({ id: gid })))).status).toBe(204);
    expect(await view(friend, a.id)).toBe(200);
  });

  it("30日たつと、中のアルバム・写真・メンバー・招待ごと消える", async () => {
    const gid = await newGroup("消えるグループ");
    const a = await post(owner, gid);
    await as(owner, () => group.DELETE(request("DELETE", `/api/groups/${gid}`), params({ id: gid })));
    await purgeExpired(env(), later(31));
    expect(await photoKeys(a.id)).toEqual([]);
    const n = await db()
      .prepare("SELECT (SELECT count(*) FROM groups WHERE id = ?1) + (SELECT count(*) FROM memberships WHERE group_id = ?1) + (SELECT count(*) FROM invites WHERE group_id = ?1) + (SELECT count(*) FROM albums WHERE group_id = ?1) AS n")
      .bind(gid)
      .first<{ n: number }>();
    expect(n?.n).toBe(0);
  });
});

describe("抜けた人のアルバム", () => {
  const leave = (who: User, gid: string, choice: string) =>
    as(who, () => member.DELETE(request("DELETE", `/api/groups/${gid}/members/${who.id}?albums=${choice}`), params({ id: gid, userId: who.id })));

  it("残して抜けたアルバムは、30日たっても消えない", async () => {
    const gid = await newGroup("残す");
    await join(friend, gid);
    const a = await post(friend, gid);
    await leave(friend, gid, "keep");
    await purgeExpired(env(), later(31));
    expect(await photoKeys(a.id)).toHaveLength(1);
    expect(await view(owner, a.id)).toBe(200);
  });

  it("外された人のアルバムは、30日たつと消える", async () => {
    const gid = await newGroup("外す");
    await join(friend, gid);
    const a = await post(friend, gid);
    await as(owner, () => member.DELETE(request("DELETE", `/api/groups/${gid}/members/${friend.id}`), params({ id: gid, userId: friend.id })));
    await purgeExpired(env(), later(31));
    expect(await photoKeys(a.id)).toEqual([]);
    expect(await db().prepare("SELECT 1 FROM memberships WHERE user_id = ? AND group_id = ?").bind(friend.id, gid).first()).toBeNull();
  });
});

describe("管理者の追加と削除", () => {
  it("管理者は管理者を足せて、足された人は管理画面を見られる", async () => {
    setEnv({ ADMIN_EMAILS: owner.email });
    expect((await as(friend, () => adminRoute.GET(request("GET", "/api/admin")))).status).toBe(404);
    const res = await as(owner, () => admins.POST(request("POST", "/api/admin/admins", { email: ` ${friend.email.toUpperCase()} ` })));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual([
      { email: owner.email, root: true },
      { email: friend.email, root: false },
    ]);
    expect((await as(friend, () => adminRoute.GET(request("GET", "/api/admin")))).status).toBe(200);
  });

  it("管理者以外は足せない・外せない", async () => {
    const stranger = await createUser("ふつうの人");
    expect((await as(stranger, () => admins.POST(request("POST", "/api/admin/admins", { email: stranger.email })))).status).toBe(404);
    expect((await as(stranger, () => adminOne.DELETE(request("DELETE", `/api/admin/admins/${friend.email}`), params({ email: friend.email })))).status).toBe(404);
  });

  it("おかしなアドレスは 400", async () => {
    expect((await as(owner, () => admins.POST(request("POST", "/api/admin/admins", { email: "not-mail" })))).status).toBe(400);
  });

  it("設定で固定した管理者と、自分自身は外せない", async () => {
    expect((await as(friend, () => adminOne.DELETE(request("DELETE", `/api/admin/admins/${owner.email}`), params({ email: owner.email })))).status).toBe(404);
    expect((await as(friend, () => adminOne.DELETE(request("DELETE", `/api/admin/admins/${friend.email}`), params({ email: friend.email })))).status).toBe(409);
  });

  it("外された人は管理画面を見られなくなる", async () => {
    expect((await as(owner, () => adminOne.DELETE(request("DELETE", `/api/admin/admins/${friend.email}`), params({ email: friend.email })))).status).toBe(204);
    expect((await as(friend, () => adminRoute.GET(request("GET", "/api/admin")))).status).toBe(404);
  });
});
