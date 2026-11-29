import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { as, createUser, params, photoKeys, request, startPlatform, stopPlatform, withLength } from "./harness";
import * as albums from "@/app/api/albums/route";
import * as album from "@/app/api/albums/[id]/route";
import * as audience from "@/app/api/albums/[id]/audience/route";
import * as photo from "@/app/api/albums/[id]/photos/[file]/route";
import * as me from "@/app/api/me/route";
import * as groups from "@/app/api/groups/route";
import * as group from "@/app/api/groups/[id]/route";
import * as members from "@/app/api/groups/[id]/members/route";
import * as invites from "@/app/api/groups/[id]/invites/route";
import * as invite from "@/app/api/invites/[token]/route";
import type { User } from "@/lib/server/auth";
import type { SavedAlbum } from "@/lib/saved-album";

let owner: User;
let friend: User;
let groupId: string;

const jpeg = (mark: number) => new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0x00, 0x02, mark]);

type Item = { kind: "photo"; id: string; orientation: "portrait" | "landscape"; note: string } | { kind: "divider"; id: string; title: string; subtitle: string };

function form(meta: { title: string; opening?: string; closing?: string; tone?: number; items: Item[] }, aud: { kind: "group" } | { kind: "people"; to: string[] } = { kind: "group" }) {
  const f = new FormData();
  f.set("meta", JSON.stringify({ opening: "", closing: "", tone: 1, ...meta }));
  meta.items.forEach((it, i) => it.kind === "photo" && f.set(`photo:${it.id}`, new File([jpeg(i)], "p.jpg", { type: "image/jpeg" })));
  f.set("group", groupId);
  f.set("audience", aud.kind);
  if (aud.kind === "people") f.set("to", JSON.stringify(aud.to));
  return f;
}

const create = async (f: FormData) => {
  const res = await as(owner, async () => albums.POST(await withLength(request("POST", "/api/albums", f))));
  expect(res.status).toBe(201);
  return (await res.json()) as SavedAlbum;
};
const read = async (who: User, id: string) => (await (await as(who, () => album.GET(request("GET", `/api/albums/${id}`), params({ id })))).json()) as SavedAlbum;

const ITEMS: Item[] = [
  { kind: "divider", id: "dv-1", title: "春", subtitle: "4月" },
  { kind: "photo", id: "ph-a", orientation: "landscape", note: "お花見" },
  { kind: "photo", id: "ph-b", orientation: "portrait", note: "" },
];

beforeAll(async () => {
  await startPlatform();
  owner = await createUser("ハル");
  friend = await createUser("ナツ");
  const res = await as(owner, () => groups.POST(request("POST", "/api/groups", { name: "  家族  " })));
  groupId = (await res.json()).id;
  const { token } = await (await as(owner, () => invites.POST(request("POST", `/api/groups/${groupId}/invites`), params({ id: groupId })))).json();
  await as(friend, () => invite.POST(request("POST", `/api/invites/${token}`), params({ token })));
});

afterAll(stopPlatform);

describe("グループ", () => {
  it("作ったグループは前後の空白を落として、自分の一覧に作成者として出る", async () => {
    const body = await (await as(owner, () => me.GET(request("GET", "/api/me")))).json();
    expect(body.user).toMatchObject({ id: owner.id, displayName: "ハル" });
    expect(body.groups).toEqual([{ id: groupId, name: "家族", role: "owner", useAddressees: false }]);
  });

  it("招待から参加した人はメンバーとして出て、メンバー一覧に作成順で並ぶ", async () => {
    const body = await (await as(friend, () => me.GET(request("GET", "/api/me")))).json();
    expect(body.groups).toEqual([{ id: groupId, name: "家族", role: "member", useAddressees: false }]);
    const list = await (await as(friend, () => members.GET(request("GET", `/api/groups/${groupId}/members`), params({ id: groupId })))).json();
    expect(list).toEqual([
      { id: owner.id, displayName: "ハル", role: "owner" },
      { id: friend.id, displayName: "ナツ", role: "member" },
    ]);
  });

  it("同じ招待で2回参加しても、メンバーは増えない", async () => {
    const { token } = await (await as(owner, () => invites.POST(request("POST", `/api/groups/${groupId}/invites`), params({ id: groupId })))).json();
    await as(friend, () => invite.POST(request("POST", `/api/invites/${token}`), params({ token })));
    const list = await (await as(friend, () => members.GET(request("GET", `/api/groups/${groupId}/members`), params({ id: groupId })))).json();
    expect(list).toHaveLength(2);
  });

  it("名前を変えると、メンバー全員の一覧に反映される", async () => {
    await as(owner, () => group.PATCH(request("PATCH", `/api/groups/${groupId}`, { name: "うちの家族" }), params({ id: groupId })));
    const body = await (await as(friend, () => me.GET(request("GET", "/api/me")))).json();
    expect(body.groups[0].name).toBe("うちの家族");
  });
});

describe("アルバム", () => {
  it("保存した内容（タイトル・言葉・並び・区切り・向き）をそのまま読める", async () => {
    const saved = await create(form({ title: " 春の記録 ", opening: "はじめに", closing: "おわりに", tone: 3, items: ITEMS }));
    const got = await read(friend, saved.id);
    expect(got).toMatchObject({
      title: "春の記録",
      opening: "はじめに",
      closing: "おわりに",
      tone: 3,
      groupId,
      ownerId: owner.id,
      ownerName: "ハル",
      audience: "group",
      to: [],
    });
    expect(got.items.map((it) => it.id)).toEqual(["dv-1", "ph-a", "ph-b"]);
    expect(got.items[0]).toMatchObject({ kind: "divider", title: "春", subtitle: "4月" });
    expect(got.items[1]).toMatchObject({ kind: "photo", orientation: "landscape", note: "お花見", file: "ph-a.jpg" });
  });

  it("写真は送ったものと同じ中身が返る", async () => {
    const saved = await create(form({ title: "写真", items: ITEMS }));
    const res = await as(friend, () => photo.GET(request("GET", `/api/albums/${saved.id}/photos/ph-b.jpg`), params({ id: saved.id, file: "ph-b.jpg" })));
    expect(res.headers.get("content-type")).toBe("image/jpeg");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(jpeg(2));
  });

  it("一覧は新しい順", async () => {
    const a = await create(form({ title: "古い", items: ITEMS }));
    await new Promise((r) => setTimeout(r, 5));
    const b = await create(form({ title: "新しい", items: ITEMS }));
    const list = (await (await as(friend, () => albums.GET(request("GET", "/api/albums")))).json()) as SavedAlbum[];
    const ids = list.map((x) => x.id);
    expect(ids.indexOf(b.id)).toBeLessThan(ids.indexOf(a.id));
  });

  it("書き換えると内容が変わり、外した写真はストレージからも消える", async () => {
    const saved = await create(form({ title: "前", items: ITEMS }));
    expect((await photoKeys(saved.id)).sort()).toEqual([`albums/${saved.id}/ph-a.jpg`, `albums/${saved.id}/ph-b.jpg`]);
    const next: Item[] = [{ kind: "photo", id: "ph-b", orientation: "landscape", note: "直した" }];
    const res = await as(owner, async () => album.PUT(await withLength(request("PUT", `/api/albums/${saved.id}`, form({ title: "後", items: next }))), params({ id: saved.id })));
    expect(res.status).toBe(200);
    const got = await read(friend, saved.id);
    expect(got).toMatchObject({ id: saved.id, title: "後", createdAt: saved.createdAt });
    expect(got.items).toEqual([{ kind: "photo", id: "ph-b", orientation: "landscape", note: "直した", file: "ph-b.jpg" }]);
    expect(await photoKeys(saved.id)).toEqual([`albums/${saved.id}/ph-b.jpg`]);
  });

  it("わたす人を「選んだ人」に変えると to に入り、「みんな」に戻すと空になる", async () => {
    const saved = await create(form({ title: "わたす", items: ITEMS }));
    const patch = (body: object) => as(owner, () => audience.PATCH(request("PATCH", `/api/albums/${saved.id}/audience`, body), params({ id: saved.id })));
    expect(await (await patch({ audience: "people", to: [friend.id] })).json()).toMatchObject({ audience: "people", to: [friend.id] });
    expect(await (await patch({ audience: "group" })).json()).toMatchObject({ audience: "group", to: [] });
  });

  it("選んだ人は複数でき、重複や自分自身は受け付けない", async () => {
    const third = await createUser("アキ");
    const { token } = await (await as(owner, () => invites.POST(request("POST", `/api/groups/${groupId}/invites`), params({ id: groupId })))).json();
    await as(third, () => invite.POST(request("POST", `/api/invites/${token}`), params({ token })));
    const saved = await create(form({ title: "ふたりへ", items: ITEMS }, { kind: "people", to: [friend.id, third.id] }));
    expect([...saved.to].sort()).toEqual([friend.id, third.id].sort());
    const post = (to: string[]) => as(owner, async () => albums.POST(await withLength(request("POST", "/api/albums", form({ title: "x", items: ITEMS }, { kind: "people", to })))));
    expect((await post([friend.id, friend.id])).status).toBe(403);
    expect((await post([owner.id])).status).toBe(403);
  });

  it("中身が正しくないものは 400（タイトルなし・写真の欠け・JPEG 以外）", async () => {
    const post = (f: FormData) => as(owner, async () => albums.POST(await withLength(request("POST", "/api/albums", f))));
    expect((await post(form({ title: "", items: ITEMS }))).status).toBe(400);
    const missing = form({ title: "欠け", items: ITEMS });
    missing.delete("photo:ph-a");
    expect((await post(missing)).status).toBe(400);
    const png = form({ title: "PNG", items: ITEMS });
    png.set("photo:ph-a", new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "a.png", { type: "image/png" }));
    expect((await post(png)).status).toBe(400);
  });

  it("消すとだれも読めなくなるが、写真は30日のあいだ残る", async () => {
    const saved = await create(form({ title: "消す", items: ITEMS }));
    expect((await as(owner, () => album.DELETE(request("DELETE", `/api/albums/${saved.id}`), params({ id: saved.id })))).status).toBe(204);
    for (const who of [owner, friend]) expect((await as(who, () => album.GET(request("GET", `/api/albums/${saved.id}`), params({ id: saved.id })))).status).toBe(404);
    expect(await photoKeys(saved.id)).toHaveLength(2);
  });
});
