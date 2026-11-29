import { deleteAlbumPhotos } from "./photo-keys";
import { keptSince } from "./retention";

type PurgeEnv = Pick<CloudflareEnv, "DB" | "PHOTOS">;

async function removeAlbums(env: PurgeEnv, ids: string[]) {
  for (const id of ids) {
    await deleteAlbumPhotos(env.PHOTOS, id);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM album_recipients WHERE album_id = ?").bind(id),
      env.DB.prepare("DELETE FROM album_addressees WHERE album_id = ?").bind(id),
      env.DB.prepare("DELETE FROM albums WHERE id = ?").bind(id),
    ]);
  }
}

async function ids(env: PurgeEnv, sql: string, ...args: string[]) {
  const { results } = await env.DB.prepare(sql).bind(...args).all<{ id: string }>();
  return results.map((r) => r.id);
}

export async function purgeExpired(env: PurgeEnv, now = Date.now()) {
  const cutoff = keptSince(now);

  const albums = await ids(env, "SELECT id FROM albums WHERE deleted_at IS NOT NULL AND deleted_at <= ?", cutoff);
  await removeAlbums(env, albums);

  const left = (await env.DB.prepare("SELECT user_id, group_id FROM memberships WHERE left_at IS NOT NULL AND left_at <= ?").bind(cutoff).all<{ user_id: string; group_id: string }>()).results;
  for (const m of left) {
    await removeAlbums(env, await ids(env, "SELECT id FROM albums WHERE owner_id = ? AND group_id = ? AND kept = 0", m.user_id, m.group_id));
    await env.DB.batch([
      env.DB.prepare("DELETE FROM album_recipients WHERE user_id = ? AND album_id IN (SELECT id FROM albums WHERE group_id = ?)").bind(m.user_id, m.group_id),
      env.DB.prepare("DELETE FROM memberships WHERE user_id = ? AND group_id = ?").bind(m.user_id, m.group_id),
    ]);
  }

  const groups = await ids(env, "SELECT id FROM groups WHERE deleted_at IS NOT NULL AND deleted_at <= ?", cutoff);
  for (const g of groups) {
    await removeAlbums(env, await ids(env, "SELECT id FROM albums WHERE group_id = ?", g));
    await env.DB.batch([
      env.DB.prepare("DELETE FROM invites WHERE group_id = ?").bind(g),
      env.DB.prepare("DELETE FROM addressees WHERE group_id = ?").bind(g),
      env.DB.prepare("DELETE FROM memberships WHERE group_id = ?").bind(g),
      env.DB.prepare("DELETE FROM groups WHERE id = ?").bind(g),
    ]);
  }

  return { albums: albums.length, memberships: left.length, groups: groups.length };
}
