import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { albumForm, as, createUser, db, params, request, setEnv, startPlatform, stopPlatform, withLength } from "./harness";
import * as authRoute from "@/app/api/auth/[...all]/route";
import * as albums from "@/app/api/albums/route";
import * as album from "@/app/api/albums/[id]/route";
import * as groups from "@/app/api/groups/route";
import * as invites from "@/app/api/groups/[id]/invites/route";
import * as invite from "@/app/api/invites/[token]/route";
import * as addressees from "@/app/api/groups/[id]/addressees/route";
import * as addressee from "@/app/api/groups/[id]/addressees/[addresseeId]/route";
import * as link from "@/app/api/admin/addressees/[addresseeId]/link/route";
import * as gift from "@/app/api/gifts/[token]/route";
import * as adminGroup from "@/app/api/admin/groups/[id]/route";
import * as me from "@/app/api/me/route";
import type { User } from "@/lib/server/auth";
import type { SavedAlbum } from "@/lib/saved-album";

let owner: User;
let member: User;
let outsider: User;
let admin: User;
let groupId: string;
let otherGroupId: string;

const newGroup = async (who: User, name: string) => (await as(who, async () => (await groups.POST(request("POST", "/api/groups", { name }))).json())).id as string;
const addAddressee = async (who: User, gid: string, name: string) =>
  as(who, () => addressees.POST(request("POST", `/api/groups/${gid}/addressees`, { name }), params({ id: gid })));
const makeAddressee = async (who: User, gid: string, name: string) => (await (await addAddressee(who, gid, name)).json()).id as string;
const issueLink = (who: User, aid: string) => as(who, () => link.POST(request("POST", `/api/admin/addressees/${aid}/link`), params({ addresseeId: aid })));
const revokeLink = (who: User, aid: string) => as(who, () => link.DELETE(request("DELETE", `/api/admin/addressees/${aid}/link`), params({ addresseeId: aid })));
const tokenFor = async (aid: string) => ((await (await issueLink(admin, aid)).json()) as { token: string }).token;
const claim = (who: User | null, token: string) => as(who, () => gift.POST(request("POST", `/api/gifts/${token}`), params({ token })));
const post = async (who: User, gid: string, aud: Parameters<typeof albumForm>[1]) =>
  as(who, async () => albums.POST(await withLength(request("POST", "/api/albums", albumForm(gid, aud)))));
const view = (who: User, a: SavedAlbum) => as(who, () => album.GET(request("GET", `/api/albums/${a.id}`), params({ id: a.id })));

beforeAll(async () => {
  await startPlatform();
  setEnv({ BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret", BETTER_AUTH_URL: "http://localhost", RESEND_API_KEY: "re_test", MAIL_FROM: "t <t@example.test>" });
  owner = await createUser("作成者");
  member = await createUser("メンバー");
  outsider = await createUser("グループ外");
  admin = await createUser("管理者");
  setEnv({ ADMIN_EMAILS: admin.email });
  groupId = await newGroup(owner, "卒業おめでとう");
  otherGroupId = await newGroup(outsider, "別");
  for (const gid of [groupId, otherGroupId]) await db().prepare("UPDATE groups SET addressees = 1 WHERE id = ?").bind(gid).run();
  const { token } = await (await as(owner, () => invites.POST(request("POST", `/api/groups/${groupId}/invites`), params({ id: groupId })))).json();
  await as(member, () => invite.POST(request("POST", `/api/invites/${token}`), params({ token })));
});

afterAll(stopPlatform);

describe("宛名の作成と一覧", () => {
  it("メンバーは作れる。グループ外は 404、未ログインは 401、名前が空なら 400", async () => {
    expect((await addAddressee(member, groupId, "先輩A")).status).toBe(201);
    expect((await addAddressee(outsider, groupId, "先輩A")).status).toBe(404);
    expect((await as(null, () => addressees.POST(request("POST", `/api/groups/${groupId}/addressees`, { name: "x" }), params({ id: groupId })))).status).toBe(401);
    expect((await addAddressee(member, groupId, "  ")).status).toBe(400);
  });

  it("一覧はメンバーだけ。トークンは返さない", async () => {
    const res = await as(owner, () => addressees.GET(request("GET", `/api/groups/${groupId}/addressees`), params({ id: groupId })));
    expect(res.status).toBe(200);
    expect(JSON.stringify(await res.json())).not.toMatch(/token/);
    expect((await as(outsider, () => addressees.GET(request("GET", `/api/groups/${groupId}/addressees`), params({ id: groupId })))).status).toBe(404);
  });

  it("消せるのは作った人とグループの作成者だけ", async () => {
    const aid = await makeAddressee(member, groupId, "消す宛名");
    const del = (who: User) => as(who, () => addressee.DELETE(request("DELETE", `/api/groups/${groupId}/addressees/${aid}`), params({ id: groupId, addresseeId: aid })));
    expect((await del(outsider)).status).toBe(404);
    expect((await del(owner)).status).toBe(204);
  });
});

describe("宛名を使うかどうか（グループのフラグ）", () => {
  const flag = (who: User, gid: string, on: unknown) => as(who, () => adminGroup.PATCH(request("PATCH", `/api/admin/groups/${gid}`, { useAddressees: on }), params({ id: gid })));

  it("切りかえられるのは管理者だけ", async () => {
    const gid = await newGroup(owner, "フラグ");
    for (const who of [owner, member, outsider]) expect((await flag(who, gid, true)).status).toBe(404);
    expect((await flag(admin, gid, "yes")).status).toBe(400);
    expect((await flag(admin, gid, true)).status).toBe(204);
    const body = await (await as(owner, () => me.GET(request("GET", "/api/me")))).json();
    expect(body.groups.find((g: { id: string }) => g.id === gid).useAddressees).toBe(true);
  });

  it("切れているグループでは、宛名の一覧・作成・削除・宛名への送信ができない", async () => {
    const gid = await newGroup(owner, "あとで切る");
    expect((await flag(admin, gid, true)).status).toBe(204);
    const aid = await makeAddressee(owner, gid, "先輩Z");
    expect((await flag(admin, gid, false)).status).toBe(204);
    expect((await as(owner, () => addressees.GET(request("GET", `/api/groups/${gid}/addressees`), params({ id: gid })))).status).toBe(404);
    expect((await addAddressee(owner, gid, "先輩Y")).status).toBe(404);
    expect((await post(owner, gid, { kind: "people", to: [aid] })).status).toBe(403);
    expect((await as(owner, () => addressee.DELETE(request("DELETE", "/x"), params({ id: gid, addresseeId: aid })))).status).toBe(404);
  });
});

describe("宛名に送ったアルバム", () => {
  it("ほかのグループの宛名には送れない", async () => {
    const foreign = await makeAddressee(outsider, otherGroupId, "よその人");
    expect((await post(owner, groupId, { kind: "people", to: [foreign] })).status).toBe(403);
  });

  it("受け取るまでは送り主にしか見えない", async () => {
    const aid = await makeAddressee(owner, groupId, "先輩B");
    const a = (await (await post(owner, groupId, { kind: "people", to: [aid] })).json()) as SavedAlbum;
    expect((await view(owner, a)).status).toBe(200);
    expect((await view(member, a)).status).toBe(404);
    expect((await view(outsider, a)).status).toBe(404);
  });
});

describe("受け取りリンク", () => {
  it("リンクを作る・取り消すのは管理者だけ。グループの作成者やメンバーは 404", async () => {
    const aid = await makeAddressee(owner, groupId, "先輩C");
    for (const who of [owner, member, outsider]) {
      expect((await issueLink(who, aid)).status).toBe(404);
      expect((await revokeLink(who, aid)).status).toBe(404);
    }
    expect((await issueLink(admin, aid)).status).toBe(201);
    expect((await revokeLink(admin, aid)).status).toBe(204);
  });

  it("メンバーの宛名一覧にはリンクの有無も出さない", async () => {
    const res = await as(member, () => addressees.GET(request("GET", `/api/groups/${groupId}/addressees`), params({ id: groupId })));
    expect(JSON.stringify(await res.json())).not.toMatch(/token|expires|link/i);
  });

  it("すでにそのグループにいる人は受け取れない（他人宛てを読めない）", async () => {
    const aid = await makeAddressee(owner, groupId, "先輩J");
    const a = (await (await post(owner, groupId, { kind: "people", to: [aid] })).json()) as SavedAlbum;
    const token = await tokenFor(aid);
    expect((await claim(member, token)).status).toBe(404);
    expect((await claim(owner, token)).status).toBe(404);
    expect((await view(member, a)).status).toBe(404);
  });

  it("確認は宛名とグループ名だけを返す", async () => {
    const aid = await makeAddressee(owner, groupId, "先輩D");
    const token = await tokenFor(aid);
    const res = await as(null, () => gift.GET(request("GET", `/api/gifts/${token}`), params({ token })));
    expect(await res.json()).toEqual({ name: "卒業おめでとう", addressee: "先輩D" });
  });

  it("受け取ると、メンバーになり、自分宛てとみんな宛てだけが見える。リンクは一度だけ", async () => {
    const mine = await makeAddressee(owner, groupId, "先輩E");
    const others = await makeAddressee(member, groupId, "先輩F");
    const toMine = (await (await post(member, groupId, { kind: "people", to: [mine] })).json()) as SavedAlbum;
    const toOthers = (await (await post(owner, groupId, { kind: "people", to: [others] })).json()) as SavedAlbum;
    const toAll = (await (await post(owner, groupId, { kind: "group" })).json()) as SavedAlbum;
    const token = await tokenFor(mine);
    const senior = await createUser("先輩E");

    expect((await claim(null, token)).status).toBe(401);
    expect((await claim(senior, token)).status).toBe(200);
    expect((await view(senior, toMine)).status).toBe(200);
    expect((await view(senior, toAll)).status).toBe(200);
    expect((await view(senior, toOthers)).status).toBe(404);
    expect((await view(owner, toMine)).status).toBe(404);

    expect((await claim(outsider, token)).status).toBe(404);
    expect((await view(outsider, toMine)).status).toBe(404);
    expect(await db().prepare("SELECT 1 FROM addressees WHERE id = ?").bind(mine).first()).toBeNull();
  });

  it("作りなおすと古いリンクは使えない。取り消したリンクも使えない", async () => {
    const aid = await makeAddressee(owner, groupId, "先輩G");
    const old = await tokenFor(aid);
    const fresh = await tokenFor(aid);
    expect((await claim(outsider, old)).status).toBe(404);
    expect((await revokeLink(admin, aid)).status).toBe(204);
    expect((await claim(outsider, fresh)).status).toBe(404);
  });

  it("期限が切れたリンクは使えない", async () => {
    const aid = await makeAddressee(owner, groupId, "先輩H");
    const token = await tokenFor(aid);
    await db().prepare("UPDATE addressees SET expires_at = ? WHERE id = ?").bind(new Date(Date.now() - 1000).toISOString(), aid).run();
    expect((await claim(outsider, token)).status).toBe(404);
  });
});

describe("受け取りリンクから来た新しい人にはログインのメールを送る", () => {
  const sent: string[] = [];

  beforeEach(() => {
    sent.length = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        sent.push(JSON.parse(String(init.body)).to);
        return new Response("{}", { status: 200 });
      }),
    );
  });

  const ask = (email: string, callbackURL: string) =>
    authRoute.POST(
      new Request("http://localhost/api/auth/sign-in/magic-link", {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost" },
        body: JSON.stringify({ email, callbackURL }),
      }),
    );

  it("有効なリンクなら送り、でたらめなリンクでは送らない", async () => {
    const aid = await makeAddressee(owner, groupId, "先輩I");
    const token = await tokenFor(aid);
    await ask("senior@example.test", `/gift/${token}`);
    await ask("faker@example.test", `/gift/${"a".repeat(43)}`);
    expect(sent).toEqual(["senior@example.test"]);
  });
});
