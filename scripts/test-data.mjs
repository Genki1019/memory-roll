import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [target, action, me] = process.argv.slice(2);
if (!["local", "remote", "staging"].includes(target) || !["seed", "clean"].includes(action) || (action === "seed" && !me)) {
  console.error("使い方: node scripts/test-data.mjs <local|remote|staging> seed <自分のユーザーID>\n        node scripts/test-data.mjs <local|remote|staging> clean");
  process.exit(1);
}

const staging = target === "staging";
const DB = staging ? "memory-roll-staging" : "memory-roll";
const BUCKET = staging ? "memory-roll-photos-staging" : "memory-roll-photos";
const whereArgs = staging ? ["--remote", "--env", "staging"] : [`--${target}`];
const where = whereArgs.join(" ");
const now = new Date().toISOString();
const LANDSCAPE = new Set([3, 7, 10, 14, 19, 22]);
const q = (v) => (v === null ? "NULL" : `'${String(v).replaceAll("'", "''")}'`);

const users = [
  { id: "test-u1", name: "テスト さくら" },
  { id: "test-u2", name: "テスト はると" },
  { id: "test-u3", name: "テスト みお" },
];

const groups = [
  { id: "test-g1", name: "テスト家族", members: [[me, "owner"], ["test-u1", "member"], ["test-u2", "member"]] },
  { id: "test-g2", name: "テスト部", members: [["test-u1", "owner"], [me, "member"], ["test-u3", "member"]] },
  { id: "test-g3", name: "テスト卒業", addressees: true, members: [[me, "owner"], ["test-u1", "member"], ["test-u2", "member"]] },
];

const DAY = 24 * 60 * 60 * 1000;
const addressees = [
  { id: "ad-test-1", name: "先輩あおい", by: "test-u1", token: "test-gift-aoi-0123456789", expires: Date.now() + 14 * DAY },
  { id: "ad-test-2", name: "先輩りく", by: "test-u2", token: "test-gift-riku-0123456789", expires: Date.now() + 14 * DAY },
  { id: "ad-test-3", name: "先輩かな", by: me, token: null, expires: null },
  { id: "ad-test-4", name: "先輩そら", by: me, token: "test-gift-sora-0123456789", expires: Date.now() - DAY },
];

const albums = [
  { id: "test-al-1", title: "みんなへの一冊", owner: "test-u1", group: "test-g1", audience: "group", to: [], tone: 1, photos: [1, 2, 3, 4], note: "みんなに見える" },
  { id: "test-al-2", title: "あなただけに", owner: "test-u2", group: "test-g1", audience: "people", to: [me], tone: 5, photos: [5, 6, 7], note: "あなたにだけ届く" },
  { id: "test-al-3", title: "見えてはいけない", owner: "test-u2", group: "test-g1", audience: "people", to: ["test-u1"], tone: 6, photos: [8, 9], note: "さくらにだけ届く。これが見えたら不具合" },
  { id: "test-al-4", title: "部活の記録", owner: "test-u3", group: "test-g2", audience: "group", to: [], tone: 3, photos: [10, 11, 12, 13], note: "テスト部のみんなへ" },
  { id: "test-al-5", title: "わたしの一冊", owner: me, group: "test-g1", audience: "group", to: [], tone: 2, photos: [14, 15, 16, 17, 18], note: "自分で作ったアルバム。直す・わたす人・くずかごを試せる" },
  { id: "test-al-6", title: "さくらへ", owner: me, group: "test-g2", audience: "people", to: ["test-u1"], tone: 4, photos: [19, 20, 21], note: "自分からさくらにだけ届く" },
  { id: "test-al-7", title: "あおい先輩へ", owner: "test-u1", group: "test-g3", audience: "people", to: ["ad-test-1"], tone: 2, photos: [1, 5, 9], note: "さくらからあおいへ。受け取るまで、さくらにしか見えない" },
  { id: "test-al-8", title: "あおい先輩とさくらへ", owner: me, group: "test-g3", audience: "people", to: ["ad-test-1", "test-u1"], tone: 3, photos: [2, 6], note: "宛名とメンバーの両方に送った" },
  { id: "test-al-9", title: "りく先輩へ", owner: "test-u2", group: "test-g3", audience: "people", to: ["ad-test-2"], tone: 4, photos: [3, 7], note: "はるとからりくへ。あおいに見えたら不具合" },
  { id: "test-al-10", title: "かな先輩へ", owner: me, group: "test-g3", audience: "people", to: ["ad-test-3"], tone: 5, photos: [4, 8, 12], note: "リンクがまだない宛名" },
  { id: "test-al-11", title: "卒業おめでとう", owner: "test-u2", group: "test-g3", audience: "group", to: [], tone: 1, photos: [10, 11, 13, 14], note: "みんなへ。受け取った人も見られる" },
];

function bodyOf(a) {
  const items = [
    { kind: "divider", id: `${a.id}-dv`, title: a.title, subtitle: "テスト" },
    ...a.photos.map((n, i) => ({ kind: "photo", id: `${a.id}-ph-${n}`, file: `${a.id}-ph-${n}.jpg`, orientation: LANDSCAPE.has(n) ? "landscape" : "portrait", note: i === 0 ? a.note : "" })),
  ];
  return { id: a.id, title: a.title, createdAt: now, groupId: a.group, ownerId: a.owner, tone: a.tone, opening: "テスト用のアルバムです。", closing: "", items };
}

function seedSql() {
  const lines = [];
  for (const u of users) lines.push(`INSERT OR IGNORE INTO "user" (id, name, email, emailVerified, createdAt, updatedAt) VALUES (${q(u.id)}, ${q(u.name)}, ${q(`${u.id}@example.invalid`)}, 1, ${q(now)}, ${q(now)});`);
  for (const g of groups) {
    lines.push(`INSERT OR IGNORE INTO groups (id, name, created_at, addressees) VALUES (${q(g.id)}, ${q(g.name)}, ${q(now)}, ${g.addressees ? 1 : 0});`);
    for (const [uid, role] of g.members) lines.push(`INSERT OR IGNORE INTO memberships (user_id, group_id, role, created_at) VALUES (${q(uid)}, ${q(g.id)}, ${q(role)}, ${q(now)});`);
  }
  for (const d of addressees) {
    const hash = d.token ? createHash("sha256").update(d.token).digest("hex") : null;
    const expires = d.expires ? new Date(d.expires).toISOString() : null;
    lines.push(`INSERT OR REPLACE INTO addressees (id, group_id, name, created_by, created_at, token_hash, expires_at) VALUES (${q(d.id)}, 'test-g3', ${q(d.name)}, ${q(d.by)}, ${q(now)}, ${q(hash)}, ${q(expires)});`);
  }
  for (const a of albums) {
    lines.push(`INSERT OR IGNORE INTO albums (id, group_id, owner_id, created_at, body, audience) VALUES (${q(a.id)}, ${q(a.group)}, ${q(a.owner)}, ${q(now)}, ${q(JSON.stringify(bodyOf(a)))}, ${q(a.audience)});`);
    for (const uid of a.to) {
      const table = uid.startsWith("ad-") ? "album_addressees (album_id, addressee_id)" : "album_recipients (album_id, user_id)";
      lines.push(`INSERT OR IGNORE INTO ${table} VALUES (${q(a.id)}, ${q(uid)});`);
    }
  }
  return lines.join("\n");
}

const cleanSql = `
UPDATE groups SET deleted_at = '2000-01-01T00:00:00.000Z' WHERE id LIKE 'test-g%';
DELETE FROM invites WHERE group_id LIKE 'test-g%';
`;

function run(args) {
  execFileSync("npx", ["wrangler", ...args], { stdio: ["ignore", "ignore", "inherit"] });
}

function execSql(sql) {
  const file = join(mkdtempSync(join(tmpdir(), "memory-roll-")), "data.sql");
  writeFileSync(file, sql);
  run(["d1", "execute", DB, ...whereArgs, "--file", file]);
}

if (action === "seed") {
  execSql(seedSql());
  for (const a of albums) {
    for (const n of a.photos) run(["r2", "object", "put", `${BUCKET}/albums/${a.id}/${a.id}-ph-${n}.jpg`, "--file", `public/dummy/p${n}.jpg`, "--content-type", "image/jpeg", ...whereArgs]);
  }
  console.log(`テストデータを入れました（${target}）。グループ ${groups.length}・ユーザー ${users.length}・アルバム ${albums.length}・宛名 ${addressees.length}`);
  for (const d of addressees) if (d.token) console.log(`  ${d.name}の受け取りリンク: /gift/${d.token}${d.expires < Date.now() ? "（期限切れ）" : ""}`);
} else {
  execSql(cleanSql);
  console.log(`テスト用のグループをゴミ箱の期限切れにしました（${target}）。次の定期実行（毎日 3:00）で、中のアルバム・写真・所属ごと消えます。`);
  console.log("そのあと、テスト用のユーザーを消すには: npx wrangler d1 execute " + DB + " " + where + " --command \"DELETE FROM \\\"user\\\" WHERE id LIKE 'test-u%'\"");
}
