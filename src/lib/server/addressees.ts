import { daysFromNow, db, hashToken, newToken } from "./auth";
import { isMember } from "./groups";
import { INVITE_DAYS } from "../limits";

export const isAddresseeId = (id: string) => id.startsWith("ad-");

export type Addressee = { id: string; name: string; createdBy: string; mine: boolean; linkExpiresAt: string | null };

export async function listAddressees(userId: string, groupId: string): Promise<Addressee[] | null> {
  if (!(await isMember(userId, groupId))) return null;
  const { results } = await db()
    .prepare(
      `SELECT d.id, d.name, u.name AS createdBy, d.created_by = ?1 AS mine, CASE WHEN d.expires_at > ?3 THEN d.expires_at END AS linkExpiresAt
       FROM addressees d JOIN "user" u ON u.id = d.created_by WHERE d.group_id = ?2 ORDER BY d.created_at`,
    )
    .bind(userId, groupId, new Date().toISOString())
    .all<Omit<Addressee, "mine"> & { mine: number }>();
  return results.map((r) => ({ ...r, mine: r.mine === 1 }));
}

export async function createAddressee(userId: string, groupId: string, name: string): Promise<Addressee | null> {
  if (!(await isMember(userId, groupId))) return null;
  const id = `ad-${crypto.randomUUID()}`;
  await db()
    .prepare("INSERT INTO addressees (id, group_id, name, created_by, created_at) VALUES (?, ?, ?, ?, ?)")
    .bind(id, groupId, name, userId, new Date().toISOString())
    .run();
  return { id, name, createdBy: "", mine: true, linkExpiresAt: null };
}

export async function deleteAddressee(userId: string, groupId: string, id: string) {
  const res = await db()
    .prepare(
      `DELETE FROM addressees WHERE id = ?3 AND group_id = ?2
       AND EXISTS (SELECT 1 FROM active_memberships m WHERE m.user_id = ?1 AND m.group_id = ?2 AND (m.role = 'owner' OR addressees.created_by = ?1))`,
    )
    .bind(userId, groupId, id)
    .run();
  return res.meta.changes > 0;
}

export async function issueGiftLink(userId: string, groupId: string, id: string) {
  if (!(await isMember(userId, groupId))) return null;
  const token = newToken();
  const expiresAt = daysFromNow(INVITE_DAYS);
  const res = await db()
    .prepare("UPDATE addressees SET token_hash = ?, expires_at = ? WHERE id = ? AND group_id = ?")
    .bind(await hashToken(token), expiresAt, id, groupId)
    .run();
  return res.meta.changes > 0 ? { token, expiresAt } : null;
}

const VALID_GIFT = `FROM addressees d JOIN groups g ON g.id = d.group_id WHERE d.token_hash = ?1 AND d.expires_at > ?2 AND g.deleted_at IS NULL`;

export async function findGift(token: string) {
  return db()
    .prepare(`SELECT d.id, d.name, g.id AS groupId, g.name AS groupName ${VALID_GIFT}`)
    .bind(await hashToken(token), new Date().toISOString())
    .first<{ id: string; name: string; groupId: string; groupName: string }>();
}

export async function giftExists(env: CloudflareEnv, token: string) {
  const row = await env.DB.prepare(`SELECT 1 ${VALID_GIFT}`).bind(await hashToken(token), new Date().toISOString()).first();
  return row !== null;
}

export async function claimGift(userId: string, token: string) {
  const gift = await findGift(token);
  if (!gift) return null;
  const hash = await hashToken(token);
  const now = new Date().toISOString();
  const [, , removed] = await db().batch([
    db()
      .prepare(
        `INSERT INTO memberships (user_id, group_id, role, created_at) SELECT ?1, group_id, 'member', ?4 FROM addressees WHERE id = ?2 AND token_hash = ?3
         ON CONFLICT (user_id, group_id) DO UPDATE SET left_at = NULL`,
      )
      .bind(userId, gift.id, hash, now),
    db()
      .prepare(
        `INSERT OR IGNORE INTO album_recipients (album_id, user_id)
         SELECT x.album_id, ?1 FROM album_addressees x JOIN albums a ON a.id = x.album_id JOIN addressees d ON d.id = x.addressee_id
         WHERE d.id = ?2 AND d.token_hash = ?3 AND a.owner_id <> ?1`,
      )
      .bind(userId, gift.id, hash),
    db().prepare("DELETE FROM addressees WHERE id = ? AND token_hash = ?").bind(gift.id, hash),
  ]);
  return removed.meta.changes > 0 ? { id: gift.groupId, name: gift.groupName } : null;
}

export async function revokeGiftLink(userId: string, groupId: string, id: string) {
  if (!(await isMember(userId, groupId))) return false;
  const res = await db().prepare("UPDATE addressees SET token_hash = NULL, expires_at = NULL WHERE id = ? AND group_id = ?").bind(id, groupId).run();
  return res.meta.changes > 0;
}
