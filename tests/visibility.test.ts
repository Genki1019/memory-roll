import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { albumForm, as, createUser, params, request, signIn, startPlatform, stopPlatform, withLength } from "./harness";
import * as albums from "@/app/api/albums/route";
import * as album from "@/app/api/albums/[id]/route";
import * as audience from "@/app/api/albums/[id]/audience/route";
import * as albumRestore from "@/app/api/albums/[id]/restore/route";
import * as photo from "@/app/api/albums/[id]/photos/[file]/route";
import * as groups from "@/app/api/groups/route";
import * as members from "@/app/api/groups/[id]/members/route";
import * as member from "@/app/api/groups/[id]/members/[userId]/route";
import * as invites from "@/app/api/groups/[id]/invites/route";
import * as invite from "@/app/api/invites/[token]/route";
import type { User } from "@/lib/server/auth";
import type { SavedAlbum } from "@/lib/saved-album";

type Who = "anonymous" | "outsider" | "member" | "recipient" | "owner";

let users: Record<Exclude<Who, "anonymous">, User>;
let groupId: string;
let groupAlbum: SavedAlbum;
let peopleAlbum: SavedAlbum;

async function join(user: User, gid: string) {
  const owner = users.owner;
  const { token } = await as(owner, async () => (await invites.POST(request("POST", `/api/groups/${gid}/invites`), params({ id: gid }))).json());
  await as(user, () => invite.POST(request("POST", `/api/invites/${token}`), params({ token })));
}

async function post(owner: User, gid: string, aud: Parameters<typeof albumForm>[1]) {
  const res = await as(owner, async () => albums.POST(await withLength(request("POST", "/api/albums", albumForm(gid, aud)))));
  expect(res.status).toBe(201);
  return (await res.json()) as SavedAlbum;
}

const view = (a: SavedAlbum) => album.GET(request("GET", `/api/albums/${a.id}`), params({ id: a.id }));
const file = (a: SavedAlbum) => {
  const it = a.items[0];
  const name = it.kind === "photo" ? it.file : "";
  return photo.GET(request("GET", `/api/albums/${a.id}/photos/${name}`), params({ id: a.id, file: name }));
};
const list = async () => ((await albums.GET(request("GET", "/api/albums"))).json() as Promise<SavedAlbum[]>);

beforeAll(async () => {
  await startPlatform();
  users = {
    owner: await createUser("送り主"),
    member: await createUser("メンバー"),
    recipient: await createUser("受け取る人"),
    outsider: await createUser("グループ外"),
  };
  groupId = (await as(users.owner, async () => (await groups.POST(request("POST", "/api/groups", { name: "家族" }))).json())).id;
  await join(users.member, groupId);
  await join(users.recipient, groupId);
  const other = (await as(users.outsider, async () => (await groups.POST(request("POST", "/api/groups", { name: "別" }))).json())).id;
  expect(other).toBeTruthy();
  groupAlbum = await post(users.owner, groupId, { kind: "group" });
  peopleAlbum = await post(users.owner, groupId, { kind: "people", to: [users.recipient.id] });
});

afterAll(stopPlatform);

const userOf = (who: Who) => (who === "anonymous" ? null : users[who]);

describe("見られる人の表（docs/features.md）", () => {
  const groupWide: [Who, number][] = [
    ["anonymous", 401],
    ["outsider", 404],
    ["member", 200],
    ["recipient", 200],
    ["owner", 200],
  ];
  const people: [Who, number][] = [
    ["anonymous", 401],
    ["outsider", 404],
    ["member", 404],
    ["recipient", 200],
    ["owner", 200],
  ];

  it.each(groupWide)("みんなへのアルバム：%s は本文 %i", async (who, status) => {
    expect((await as(userOf(who), () => view(groupAlbum))).status).toBe(status);
  });
  it.each(groupWide)("みんなへのアルバム：%s は写真 %i", async (who, status) => {
    expect((await as(userOf(who), () => file(groupAlbum))).status).toBe(status);
  });
  it.each(people)("選んだ人へのアルバム：%s は本文 %i", async (who, status) => {
    expect((await as(userOf(who), () => view(peopleAlbum))).status).toBe(status);
  });
  it.each(people)("選んだ人へのアルバム：%s は写真 %i", async (who, status) => {
    expect((await as(userOf(who), () => file(peopleAlbum))).status).toBe(status);
  });

  it("一覧には見られるものだけが出る", async () => {
    const ids = async (who: User) => (await as(who, list)).map((a) => a.id).sort();
    expect(await ids(users.outsider)).toEqual([]);
    expect(await ids(users.member)).toEqual([groupAlbum.id]);
    expect(await ids(users.recipient)).toEqual([groupAlbum.id, peopleAlbum.id].sort());
    expect(await ids(users.owner)).toEqual([groupAlbum.id, peopleAlbum.id].sort());
  });

  it("未ログインは一覧も 401", async () => {
    expect((await as(null, () => albums.GET(request("GET", "/api/albums")))).status).toBe(401);
  });

  it("見られない人には言葉（コメント）も返らない", async () => {
    const res = await as(users.member, () => view(peopleAlbum));
    expect(await res.text()).not.toContain("ないしょの一言");
  });
});

describe("送り主だけができる操作", () => {
  const others: Who[] = ["anonymous", "outsider", "member", "recipient"];

  it.each(others)("%s は削除できない", async (who) => {
    const res = await as(userOf(who), () => album.DELETE(request("DELETE", `/api/albums/${groupAlbum.id}`), params({ id: groupAlbum.id })));
    expect(res.status).toBe(who === "anonymous" ? 401 : 404);
  });

  it.each(others)("%s はわたす人を変えられない", async (who) => {
    const res = await as(userOf(who), () =>
      audience.PATCH(request("PATCH", `/api/albums/${peopleAlbum.id}/audience`, { audience: "group" }), params({ id: peopleAlbum.id })),
    );
    expect(res.status).toBe(who === "anonymous" ? 401 : 404);
  });

  it.each(others)("%s は書き換えられない", async (who) => {
    const res = await as(userOf(who), async () =>
      album.PUT(await withLength(request("PUT", `/api/albums/${groupAlbum.id}`, albumForm(groupId, { kind: "group" }, "上書き"))), params({ id: groupAlbum.id })),
    );
    expect(res.status).toBe(who === "anonymous" ? 401 : 404);
  });

  it("くずかごから戻せるのは送り主だけ", async () => {
    const trashed = await post(users.owner, groupId, { kind: "group" });
    await as(users.owner, () => album.DELETE(request("DELETE", `/api/albums/${trashed.id}`), params({ id: trashed.id })));
    const putBack = (who: Who) => as(userOf(who), () => albumRestore.POST(request("POST", `/api/albums/${trashed.id}/restore`), params({ id: trashed.id })));
    for (const who of others) expect((await putBack(who)).status).toBe(who === "anonymous" ? 401 : 404);
    const res = await putBack("owner");
    expect(res.status).toBe(200);
    expect(((await res.json()) as SavedAlbum).id).toBe(trashed.id);
    expect((await putBack("owner")).status).toBe(404);
  });
});

describe("送るときの確認", () => {
  it("グループ外の人は、そのグループに送れない", async () => {
    const res = await as(users.outsider, async () => albums.POST(await withLength(request("POST", "/api/albums", albumForm(groupId, { kind: "group" })))));
    expect(res.status).toBe(403);
  });

  it("グループ外の人を受け取る人にできない", async () => {
    const res = await as(users.owner, async () =>
      albums.POST(await withLength(request("POST", "/api/albums", albumForm(groupId, { kind: "people", to: [users.outsider.id] })))),
    );
    expect(res.status).toBe(403);
  });

  it("グループ外の人はメンバーの一覧を見られない", async () => {
    expect((await as(users.outsider, () => members.GET(request("GET", `/api/groups/${groupId}/members`), params({ id: groupId })))).status).toBe(404);
  });

  it("メンバーの一覧にメールは含まれない", async () => {
    const res = await as(users.member, () => members.GET(request("GET", `/api/groups/${groupId}/members`), params({ id: groupId })));
    expect(await res.text()).not.toContain("@");
  });

  it("別のサイトからの送信は 403", async () => {
    signIn(users.owner);
    const req = new Request("http://localhost/api/groups", { method: "POST", headers: { host: "localhost", origin: "https://evil.example" }, body: "{}" });
    expect((await groups.POST(req)).status).toBe(403);
  });

  it("保存した写真に撮影情報（APP1）が残らない", async () => {
    signIn(users.owner);
    const res = await file(groupAlbum);
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect(bytes.includes(0xe1)).toBe(false);
  });
});

const leave = (who: User, choice: "keep" | "delete") =>
  as(who, () => member.DELETE(request("DELETE", `/api/groups/${groupId}/members/${who.id}?albums=${choice}`), params({ id: groupId, userId: who.id })));

describe("抜けた人", () => {
  it("抜けた受け取る人は、そのアルバムを見られない", async () => {
    const leaver = await createUser("抜ける人");
    await join(leaver, groupId);
    const a = await post(users.owner, groupId, { kind: "people", to: [leaver.id] });
    expect((await as(leaver, () => view(a))).status).toBe(200);
    expect((await leave(leaver, "keep")).status).toBe(204);
    expect((await as(leaver, () => view(a))).status).toBe(404);
    expect((await as(leaver, () => file(a))).status).toBe(404);
  });

  it("「消して抜けた」送り主のアルバムは、だれにも見えなくなる", async () => {
    const leaver = await createUser("消して抜ける送り主");
    await join(leaver, groupId);
    const a = await post(leaver, groupId, { kind: "group" });
    await leave(leaver, "delete");
    for (const who of [leaver, users.member, users.owner]) expect((await as(who, () => view(a))).status).toBe(404);
  });

  it("「残して抜けた」送り主のアルバムは、同じ人たちに見え続けるが、本人には見えない", async () => {
    const leaver = await createUser("残して抜ける送り主");
    await join(leaver, groupId);
    const a = await post(leaver, groupId, { kind: "people", to: [users.recipient.id] });
    await leave(leaver, "keep");
    expect((await as(users.recipient, () => view(a))).status).toBe(200);
    expect((await as(users.recipient, () => file(a))).status).toBe(200);
    expect((await as(users.member, () => view(a))).status).toBe(404);
    expect((await as(leaver, () => view(a))).status).toBe(404);
  });

  it("外された送り主のアルバムは見えなくなり、もう一度参加すると元に戻る", async () => {
    const removed = await createUser("外される送り主");
    await join(removed, groupId);
    const a = await post(removed, groupId, { kind: "group" });
    await as(users.owner, () => member.DELETE(request("DELETE", `/api/groups/${groupId}/members/${removed.id}`), params({ id: groupId, userId: removed.id })));
    expect((await as(users.member, () => view(a))).status).toBe(404);
    await join(removed, groupId);
    expect((await as(users.member, () => view(a))).status).toBe(200);
  });
});
