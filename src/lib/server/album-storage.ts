import { getCloudflareContext } from "@opennextjs/cloudflare";
import { db, type User } from "./auth";
import { isAddresseeId } from "./addressees";
import { isMember } from "./groups";
import { photoPrefix } from "./photo-keys";
import { keptSince, purgeDate } from "./retention";
import { stripJpegMetadata } from "./strip-jpeg-metadata";
import { SAFE_ID, type AlbumDraft, type SavedAlbum, type SavedItem } from "../saved-album";

export const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg" };

const TYPE_OF_EXT = Object.fromEntries(Object.entries(PHOTO_TYPES).map(([t, e]) => [e, t]));

const bucket = () => getCloudflareContext().env.PHOTOS;

type Base = Pick<SavedAlbum, "id" | "createdAt" | "groupId" | "ownerId">;
type Stored = Omit<SavedAlbum, "audience" | "to" | "ownerName">;

async function writePhotos(base: Base, draft: AlbumDraft, photos: Map<string, File>): Promise<Stored> {
  const items: SavedItem[] = [];
  for (const it of draft.items) {
    if (it.kind === "divider") {
      items.push(it);
      continue;
    }
    const file = photos.get(it.id);
    const body = file ? stripJpegMetadata(Buffer.from(await file.arrayBuffer())) : null;
    if (!body) throw new Error(`invalid jpeg: ${it.id}`);
    const name = `${it.id}.${PHOTO_TYPES[file!.type]}`;
    await bucket().put(photoPrefix(base.id) + name, body, { httpMetadata: { contentType: file!.type } });
    items.push({ ...it, file: name });
  }

  const keep = new Set(items.flatMap((it) => (it.kind === "photo" ? [photoPrefix(base.id) + it.file] : [])));
  const listed = await bucket().list({ prefix: photoPrefix(base.id) });
  const stale = listed.objects.map((o) => o.key).filter((k) => !keep.has(k));
  if (stale.length > 0) await bucket().delete(stale);

  return { ...draft, ...base, items };
}

export type Audience = { kind: "group" } | { kind: "people"; to: string[] };

const RECIPIENT_LIMIT = 50;

const SELECT_ALBUM = `SELECT a.body, a.audience, u.name AS owner_name,
  (SELECT group_concat(id) FROM (SELECT r.user_id AS id FROM album_recipients r WHERE r.album_id = a.id
    UNION ALL SELECT x.addressee_id FROM album_addressees x WHERE x.album_id = a.id)) AS recipients
  FROM albums a JOIN "user" u ON u.id = a.owner_id`;

const VISIBLE = `JOIN active_memberships m ON m.group_id = a.group_id AND m.user_id = ?1
  WHERE a.deleted_at IS NULL
  AND (a.kept = 1 OR EXISTS (SELECT 1 FROM active_memberships om WHERE om.group_id = a.group_id AND om.user_id = a.owner_id))
  AND (a.audience = 'group' OR a.owner_id = ?1 OR EXISTS (SELECT 1 FROM album_recipients r WHERE r.album_id = a.id AND r.user_id = ?1))`;

type Row = { body: string; audience: "group" | "people"; owner_name: string; recipients: string | null };

function toAlbum(row: Row): SavedAlbum {
  const body = JSON.parse(row.body) as SavedAlbum;
  return { ...body, audience: row.audience, to: row.recipients ? row.recipients.split(",") : [], ownerName: row.owner_name };
}

const splitTo = (to: string[]) => ({ users: to.filter((id) => !isAddresseeId(id)), addressees: to.filter(isAddresseeId) });

const placeholders = (ids: string[]) => ids.map(() => "?").join(",");

async function validAudience(groupId: string, ownerId: string, audience: Audience) {
  if (audience.kind === "group") return true;
  const to = [...new Set(audience.to)].filter((id) => id !== ownerId);
  if (to.length === 0 || to.length !== audience.to.length || to.length > RECIPIENT_LIMIT) return false;
  const { users, addressees } = splitTo(to);
  const row = await db()
    .prepare(
      `SELECT (SELECT count(*) FROM active_memberships WHERE group_id = ? AND user_id IN (${placeholders(users) || "NULL"}))
        + (SELECT count(*) FROM addressees d JOIN groups g ON g.id = d.group_id WHERE g.id = ? AND g.addressees = 1 AND d.id IN (${placeholders(addressees) || "NULL"})) AS n`,
    )
    .bind(groupId, ...users, groupId, ...addressees)
    .first<{ n: number }>();
  return row?.n === to.length;
}

function writeAudience(albumId: string, audience: Audience) {
  const { users, addressees } = splitTo(audience.kind === "people" ? audience.to : []);
  return [
    db().prepare("UPDATE albums SET audience = ? WHERE id = ?").bind(audience.kind, albumId),
    db().prepare("DELETE FROM album_recipients WHERE album_id = ?").bind(albumId),
    db().prepare("DELETE FROM album_addressees WHERE album_id = ?").bind(albumId),
    ...users.map((userId) => db().prepare("INSERT INTO album_recipients (album_id, user_id) VALUES (?, ?)").bind(albumId, userId)),
    ...addressees.map((id) => db().prepare("INSERT INTO album_addressees (album_id, addressee_id) VALUES (?, ?)").bind(albumId, id)),
  ];
}

async function ownedAlbum(user: User, id: string) {
  if (!SAFE_ID.test(id)) return null;
  return db()
    .prepare(
      "SELECT a.group_id, a.created_at FROM albums a JOIN active_memberships m ON m.group_id = a.group_id AND m.user_id = a.owner_id WHERE a.id = ? AND a.owner_id = ? AND a.deleted_at IS NULL",
    )
    .bind(id, user.id)
    .first<{ group_id: string; created_at: string }>();
}

export async function saveAlbum(user: User, groupId: string, audience: Audience, draft: AlbumDraft, photos: Map<string, File>) {
  const [member, valid] = await Promise.all([isMember(user.id, groupId), validAudience(groupId, user.id, audience)]);
  if (!member || !valid) return null;
  const base: Base = { id: `al-${crypto.randomUUID()}`, createdAt: new Date().toISOString(), groupId, ownerId: user.id };
  const album = await writePhotos(base, draft, photos);
  await db().batch([
    db()
      .prepare("INSERT INTO albums (id, group_id, owner_id, created_at, body) VALUES (?, ?, ?, ?, ?)")
      .bind(album.id, groupId, user.id, album.createdAt, JSON.stringify(album)),
    ...writeAudience(album.id, audience),
  ]);
  return getAlbum(user, album.id);
}

export async function updateAlbum(user: User, id: string, audience: Audience, draft: AlbumDraft, photos: Map<string, File>) {
  const row = await ownedAlbum(user, id);
  if (!row || !(await validAudience(row.group_id, user.id, audience))) return null;
  const album = await writePhotos({ id, createdAt: row.created_at, groupId: row.group_id, ownerId: user.id }, draft, photos);
  await db().batch([db().prepare("UPDATE albums SET body = ? WHERE id = ?").bind(JSON.stringify(album), id), ...writeAudience(id, audience)]);
  return getAlbum(user, id);
}

export async function deleteAlbum(user: User, id: string) {
  if (!(await ownedAlbum(user, id))) return false;
  await db().prepare("UPDATE albums SET deleted_at = ? WHERE id = ?").bind(new Date().toISOString(), id).run();
  return true;
}

const TRASHED = `FROM albums a JOIN active_memberships m ON m.group_id = a.group_id AND m.user_id = a.owner_id
  WHERE a.owner_id = ?1 AND a.deleted_at IS NOT NULL AND a.deleted_at > ?2`;

export type TrashedAlbum = { id: string; title: string; tone: number; groupId: string; deletedAt: string; purgeAt: string };

export async function listTrash(user: User): Promise<TrashedAlbum[]> {
  const { results } = await db()
    .prepare(`SELECT a.id, a.group_id AS groupId, a.deleted_at AS deletedAt, json_extract(a.body, '$.title') AS title, json_extract(a.body, '$.tone') AS tone ${TRASHED} ORDER BY a.deleted_at DESC`)
    .bind(user.id, keptSince())
    .all<Omit<TrashedAlbum, "purgeAt">>();
  return results.map((r) => ({ ...r, purgeAt: purgeDate(r.deletedAt) }));
}

export async function restoreAlbum(user: User, id: string) {
  if (!SAFE_ID.test(id)) return null;
  const res = await db()
    .prepare(`UPDATE albums SET deleted_at = NULL WHERE id = ?3 AND id IN (SELECT a.id ${TRASHED} AND a.id = ?3)`)
    .bind(user.id, keptSince(), id)
    .run();
  return res.meta.changes > 0 ? getAlbum(user, id) : null;
}

export async function getAlbum(user: User, id: string): Promise<SavedAlbum | null> {
  if (!SAFE_ID.test(id)) return null;
  const row = await db().prepare(`${SELECT_ALBUM} ${VISIBLE} AND a.id = ?2`).bind(user.id, id).first<Row>();
  return row ? toAlbum(row) : null;
}

export async function listAlbums(user: User): Promise<SavedAlbum[]> {
  const { results } = await db().prepare(`${SELECT_ALBUM} ${VISIBLE} ORDER BY a.created_at DESC`).bind(user.id).all<Row>();
  return results.map(toAlbum);
}

export async function readPhoto(user: User, albumId: string, file: string) {
  const [name, ext] = file.split(".");
  if (!SAFE_ID.test(albumId) || !SAFE_ID.test(name ?? "") || !TYPE_OF_EXT[ext ?? ""]) return null;
  const visible = await db().prepare(`SELECT 1 FROM albums a ${VISIBLE} AND a.id = ?2`).bind(user.id, albumId).first();
  if (!visible) return null;
  const obj = await bucket().get(`${photoPrefix(albumId)}${name}.${ext}`);
  return obj ? { body: await obj.arrayBuffer(), type: TYPE_OF_EXT[ext] } : null;
}

export async function changeAudience(user: User, id: string, audience: Audience) {
  const row = await ownedAlbum(user, id);
  if (!row || !(await validAudience(row.group_id, user.id, audience))) return null;
  await db().batch(writeAudience(id, audience));
  return getAlbum(user, id);
}

