import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { as, createUser, db, params, request, setEnv, startPlatform, stopPlatform } from "./harness";
import * as authRoute from "@/app/api/auth/[...all]/route";
import * as admin from "@/app/api/admin/route";
import * as me from "@/app/api/me/route";
import * as groups from "@/app/api/groups/route";
import * as group from "@/app/api/groups/[id]/route";
import * as members from "@/app/api/groups/[id]/members/route";
import * as member from "@/app/api/groups/[id]/members/[userId]/route";
import * as invites from "@/app/api/groups/[id]/invites/route";
import * as inviteOne from "@/app/api/groups/[id]/invites/[inviteId]/route";
import * as restore from "@/app/api/groups/[id]/restore/route";
import * as invite from "@/app/api/invites/[token]/route";
import type { User } from "@/lib/server/auth";

let owner: User;
let member1: User;
let outsider: User;
let groupId: string;

const newGroup = async (who: User, name = "家族") => (await as(who, async () => (await groups.POST(request("POST", "/api/groups", { name }))).json())).id as string;
const issue = async (who: User, gid: string) => as(who, () => invites.POST(request("POST", `/api/groups/${gid}/invites`), params({ id: gid })));
const accept = (who: User | null, token: string) => as(who, () => invite.POST(request("POST", `/api/invites/${token}`), params({ token })));

beforeAll(async () => {
  await startPlatform();
  setEnv({ BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret", BETTER_AUTH_URL: "http://localhost", RESEND_API_KEY: "re_test", MAIL_FROM: "t <t@example.test>" });
  owner = await createUser("作成者");
  member1 = await createUser("メンバー");
  outsider = await createUser("グループ外");
  groupId = await newGroup(owner);
  const { token } = await (await issue(owner, groupId)).json();
  await accept(member1, token);
});

afterAll(stopPlatform);

describe("GET /api/me", () => {
  it("未ログインは 401", async () => {
    expect((await as(null, () => me.GET(request("GET", "/api/me")))).status).toBe(401);
  });
  it("入っているグループだけを返す", async () => {
    const body = await (await as(member1, () => me.GET(request("GET", "/api/me")))).json();
    expect(body.groups.map((g: { id: string }) => g.id)).toEqual([groupId]);
  });
});

describe("POST /api/groups", () => {
  it("名前が空なら 400", async () => {
    expect((await as(owner, () => groups.POST(request("POST", "/api/groups", { name: "  " })))).status).toBe(400);
  });
  it("作った人が作成者になる", async () => {
    const res = await as(owner, () => groups.POST(request("POST", "/api/groups", { name: "部署" })));
    expect(res.status).toBe(201);
    expect((await res.json()).role).toBe("owner");
  });
});

describe("PATCH・DELETE /api/groups/:id", () => {
  it("作成者以外は名前を変えられない", async () => {
    for (const who of [member1, outsider]) {
      const res = await as(who, () => group.PATCH(request("PATCH", `/api/groups/${groupId}`, { name: "乗っ取り" }), params({ id: groupId })));
      expect(res.status).toBe(403);
    }
  });
  it("作成者は名前を変えられる", async () => {
    const res = await as(owner, () => group.PATCH(request("PATCH", `/api/groups/${groupId}`, { name: "家族（改）" }), params({ id: groupId })));
    expect(res.status).toBe(200);
  });
  it("作成者以外は削除できない", async () => {
    for (const who of [member1, outsider]) {
      expect((await as(who, () => group.DELETE(request("DELETE", `/api/groups/${groupId}`), params({ id: groupId })))).status).toBe(403);
    }
  });
  it("作成者が削除すると、メンバーの一覧から消え、招待も使えなくなる", async () => {
    const gid = await newGroup(owner, "消すグループ");
    const { token } = await (await issue(owner, gid)).json();
    expect((await as(owner, () => group.DELETE(request("DELETE", `/api/groups/${gid}`), params({ id: gid })))).status).toBe(204);
    const body = await (await as(owner, () => me.GET(request("GET", "/api/me")))).json();
    expect(body.groups.map((g: { id: string }) => g.id)).not.toContain(gid);
    expect((await accept(outsider, token)).status).toBe(404);
  });
});

describe("招待", () => {
  it("グループ外の人は発行できない", async () => {
    expect((await issue(outsider, groupId)).status).toBe(404);
  });
  it("メンバーは発行でき、自分が発行したものだけ一覧に出る", async () => {
    await issue(member1, groupId);
    const mine = await (await as(member1, () => invites.GET(request("GET", `/api/groups/${groupId}/invites`), params({ id: groupId })))).json();
    expect(mine.every((i: { mine: boolean }) => i.mine)).toBe(true);
    const all = await (await as(owner, () => invites.GET(request("GET", `/api/groups/${groupId}/invites`), params({ id: groupId })))).json();
    expect(all.length).toBeGreaterThan(mine.length);
  });
  it("DB にはトークンそのものを保存しない", async () => {
    const { token } = await (await issue(owner, groupId)).json();
    expect(await db().prepare("SELECT 1 FROM invites WHERE token_hash = ?").bind(token).first()).toBeNull();
  });
  it("確認はだれでもできるが、グループ名しか返さない", async () => {
    const { token } = await (await issue(owner, groupId)).json();
    const res = await as(null, () => invite.GET(request("GET", `/api/invites/${token}`), params({ token })));
    expect(Object.keys(await res.json())).toEqual(["name"]);
  });
  it("参加にはログインが要る", async () => {
    const { token } = await (await issue(owner, groupId)).json();
    expect((await accept(null, token)).status).toBe(401);
  });
  it("でたらめなトークンは 404", async () => {
    expect((await accept(outsider, "x".repeat(43))).status).toBe(404);
  });
  it("期限切れは使えない", async () => {
    const { token } = await (await issue(owner, groupId)).json();
    await db().prepare("UPDATE invites SET expires_at = '2000-01-01T00:00:00.000Z'").run();
    expect((await accept(outsider, token)).status).toBe(404);
  });
  it("取り消せるのは発行した人と作成者だけ", async () => {
    await issue(owner, groupId);
    const [target] = await (await as(owner, () => invites.GET(request("GET", `/api/groups/${groupId}/invites`), params({ id: groupId })))).json();
    const revoke = (who: User) => as(who, () => inviteOne.DELETE(request("DELETE", `/api/groups/${groupId}/invites/${target.id}`), params({ id: groupId, inviteId: target.id })));
    expect((await revoke(member1)).status).toBe(404);
    expect((await revoke(outsider)).status).toBe(404);
    expect((await revoke(owner)).status).toBe(204);
  });
});

describe("メンバー", () => {
  it("グループ外は一覧を見られない", async () => {
    expect((await as(outsider, () => members.GET(request("GET", `/api/groups/${groupId}/members`), params({ id: groupId })))).status).toBe(404);
  });
  it("メンバーは他の人を外せない", async () => {
    const res = await as(member1, () => member.DELETE(request("DELETE", `/api/groups/${groupId}/members/${owner.id}`), params({ id: groupId, userId: owner.id })));
    expect(res.status).toBe(403);
  });
  it("作成者は外せない（409）", async () => {
    const res = await as(owner, () => member.DELETE(request("DELETE", `/api/groups/${groupId}/members/${owner.id}?albums=keep`), params({ id: groupId, userId: owner.id })));
    expect(res.status).toBe(409);
  });
  it("自分で抜けるときは、アルバムを残すか消すかの指定が要る", async () => {
    const res = await as(member1, () => member.DELETE(request("DELETE", `/api/groups/${groupId}/members/${member1.id}`), params({ id: groupId, userId: member1.id })));
    expect(res.status).toBe(400);
  });
  it("作成者は他のメンバーを外せる", async () => {
    const extra = await createUser("外される人");
    const { token } = await (await issue(owner, groupId)).json();
    await accept(extra, token);
    const res = await as(owner, () => member.DELETE(request("DELETE", `/api/groups/${groupId}/members/${extra.id}`), params({ id: groupId, userId: extra.id })));
    expect(res.status).toBe(204);
  });
});

describe("権限（抜けた人・くずかごのグループ）", () => {
  const rename = (who: User, gid: string) => as(who, () => group.PATCH(request("PATCH", `/api/groups/${gid}`, { name: "乗っ取り" }), params({ id: gid })));
  const remove = (who: User, gid: string) => as(who, () => group.DELETE(request("DELETE", `/api/groups/${gid}`), params({ id: gid })));
  const listMembers = (who: User, gid: string) => as(who, () => members.GET(request("GET", `/api/groups/${gid}/members`), params({ id: gid })));
  const listInvites = (who: User, gid: string) => as(who, () => invites.GET(request("GET", `/api/groups/${gid}/invites`), params({ id: gid })));
  const putBack = (who: User, gid: string) => as(who, () => restore.POST(request("POST", `/api/groups/${gid}/restore`), params({ id: gid })));

  let leaver: User;
  beforeAll(async () => {
    leaver = await createUser("抜けた人");
    const { token } = await (await issue(owner, groupId)).json();
    await accept(leaver, token);
    await as(leaver, () => member.DELETE(request("DELETE", `/api/groups/${groupId}/members/${leaver.id}?albums=keep`), params({ id: groupId, userId: leaver.id })));
  });

  it("抜けた人は名前の変更も削除もできない", async () => {
    expect((await rename(leaver, groupId)).status).toBe(403);
    expect((await remove(leaver, groupId)).status).toBe(403);
  });
  it("抜けた人とグループ外の人は、メンバーと招待の一覧を見られない", async () => {
    for (const who of [leaver, outsider]) {
      expect((await listMembers(who, groupId)).status).toBe(404);
      expect((await listInvites(who, groupId)).status).toBe(404);
    }
  });
  it("抜けた人は、自分が発行した招待も取り消せない", async () => {
    const { token } = await (await issue(owner, groupId)).json();
    const extra = await createUser("あとで抜ける人");
    await accept(extra, token);
    await issue(extra, groupId);
    const [mine] = await (await listInvites(extra, groupId)).json();
    await as(extra, () => member.DELETE(request("DELETE", `/api/groups/${groupId}/members/${extra.id}?albums=keep`), params({ id: groupId, userId: extra.id })));
    const res = await as(extra, () => inviteOne.DELETE(request("DELETE", `/api/groups/${groupId}/invites/${mine.id}`), params({ id: groupId, inviteId: mine.id })));
    expect(res.status).toBe(404);
  });
  it("くずかごのグループは、作成者にもメンバーにも一覧を見せない", async () => {
    const gid = await newGroup(owner, "くずかごの一覧");
    const { token } = await (await issue(owner, gid)).json();
    await accept(member1, token);
    await remove(owner, gid);
    for (const who of [owner, member1]) {
      expect((await listMembers(who, gid)).status).toBe(404);
      expect((await listInvites(who, gid)).status).toBe(404);
    }
  });
  it("くずかごから戻せるのは作成者だけ", async () => {
    const gid = await newGroup(owner, "戻すグループ");
    const { token } = await (await issue(owner, gid)).json();
    await accept(member1, token);
    await remove(owner, gid);
    expect((await putBack(member1, gid)).status).toBe(404);
    expect((await putBack(outsider, gid)).status).toBe(404);
    expect((await putBack(owner, gid)).status).toBe(204);
    expect((await listMembers(member1, gid)).status).toBe(200);
  });
  it("くずかごに入っていないグループは戻せない（何も起きない）", async () => {
    expect((await putBack(owner, groupId)).status).toBe(404);
  });
});

describe("GET /api/admin", () => {
  it("ADMIN_EMAILS が空ならだれも見られない", async () => {
    setEnv({ ADMIN_EMAILS: "" });
    expect((await as(owner, () => admin.GET(request("GET", "/api/admin")))).status).toBe(404);
  });
  it("管理者以外は 404、未ログインは 401", async () => {
    setEnv({ ADMIN_EMAILS: owner.email });
    expect((await as(member1, () => admin.GET(request("GET", "/api/admin")))).status).toBe(404);
    expect((await as(null, () => admin.GET(request("GET", "/api/admin")))).status).toBe(401);
  });
  it("管理者には、グループ・メンバー・招待が見え、アルバムは含まれない", async () => {
    setEnv({ ADMIN_EMAILS: ` ${owner.email.toUpperCase()} , other@example.test` });
    const res = await as(owner, () => admin.GET(request("GET", "/api/admin")));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.groups.find((g: { id: string }) => g.id === groupId).members.length).toBeGreaterThanOrEqual(2);
    expect(JSON.stringify(body)).not.toMatch(/album|note|"body"/);
  });
});

describe("ログインのメール（招待リンクから来た人だけ新しく登録できる）", () => {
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

  it("登録済みの人には送る", async () => {
    const res = await ask(owner.email, "/");
    expect(res.status).toBe(200);
    expect(sent).toEqual([owner.email]);
  });

  it("知らないアドレスには送らないが、送ったふりをする（登録の有無を漏らさない）", async () => {
    const res = await ask("stranger@example.test", "/");
    expect(res.status).toBe(200);
    expect(sent).toEqual([]);
  });

  it("有効な招待リンクから来た新しい人には送る", async () => {
    const { token } = await (await issue(owner, groupId)).json();
    await ask("newcomer@example.test", `/join/${token}`);
    expect(sent).toEqual(["newcomer@example.test"]);
  });

  it("でたらめな招待リンクでは送らない", async () => {
    await ask("faker@example.test", `/join/${"a".repeat(43)}`);
    expect(sent).toEqual([]);
  });
});
