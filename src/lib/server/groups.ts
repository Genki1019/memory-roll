import { daysFromNow, db, hashToken, newToken } from "./auth";
import { INVITE_DAYS } from "../limits";
import { keptSince, purgeDate } from "./retention";

export type Group = { id: string; name: string; role: "owner" | "member"; useAddressees: boolean };

export async function createGroup(userId: string, name: string): Promise<Group> {
  const id = `gr-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  await db().batch([
    db().prepare("INSERT INTO groups (id, name, created_at) VALUES (?, ?, ?)").bind(id, name, now),
    db().prepare("INSERT INTO memberships (user_id, group_id, role, created_at) VALUES (?, ?, 'owner', ?)").bind(userId, id, now),
  ]);
  return { id, name, role: "owner", useAddressees: false };
}

export async function listGroups(userId: string): Promise<Group[]> {
  const { results } = await db()
    .prepare("SELECT g.id, g.name, m.role, g.addressees AS useAddressees FROM active_memberships m JOIN groups g ON g.id = m.group_id WHERE m.user_id = ? ORDER BY m.created_at")
    .bind(userId)
    .all<Omit<Group, "useAddressees"> & { useAddressees: number }>();
  return results.map((g) => ({ ...g, useAddressees: g.useAddressees === 1 }));
}

export async function isMember(userId: string, groupId: string) {
  const row = await db().prepare("SELECT 1 FROM active_memberships WHERE user_id = ? AND group_id = ?").bind(userId, groupId).first();
  return row !== null;
}

export async function createInvite(userId: string, groupId: string) {
  if (!(await isMember(userId, groupId))) return null;
  const token = newToken();
  const expiresAt = daysFromNow(INVITE_DAYS);
  await db()
    .prepare("INSERT INTO invites (token_hash, group_id, created_by, expires_at) VALUES (?, ?, ?, ?)")
    .bind(await hashToken(token), groupId, userId, expiresAt)
    .run();
  return { token, expiresAt };
}

export async function findInvite(token: string) {
  return db()
    .prepare("SELECT g.id, g.name FROM invites i JOIN groups g ON g.id = i.group_id WHERE i.token_hash = ? AND i.expires_at > ? AND g.deleted_at IS NULL")
    .bind(await hashToken(token), new Date().toISOString())
    .first<{ id: string; name: string }>();
}

export async function joinGroup(userId: string, groupId: string) {
  await db()
    .prepare("INSERT INTO memberships (user_id, group_id, role, created_at) VALUES (?, ?, 'member', ?) ON CONFLICT (user_id, group_id) DO UPDATE SET left_at = NULL")
    .bind(userId, groupId, new Date().toISOString())
    .run();
}

export type Member = { id: string; displayName: string; role: "owner" | "member" };

export async function listMembers(userId: string, groupId: string): Promise<Member[] | null> {
  const { results } = await db()
    .prepare(
      `SELECT u.id, u.name AS displayName, m.role FROM active_memberships m JOIN "user" u ON u.id = m.user_id
       WHERE m.group_id = ?1 AND EXISTS (SELECT 1 FROM active_memberships WHERE user_id = ?2 AND group_id = ?1) ORDER BY m.created_at`,
    )
    .bind(groupId, userId)
    .all<Member>();
  return results.length > 0 ? results : null;
}

const IS_OWNER = "EXISTS (SELECT 1 FROM active_memberships WHERE user_id = ?1 AND group_id = ?2 AND role = 'owner')";

async function roleOf(userId: string, groupId: string) {
  const row = await db().prepare("SELECT role FROM active_memberships WHERE user_id = ? AND group_id = ?").bind(userId, groupId).first<{ role: Group["role"] }>();
  return row?.role ?? null;
}

export async function renameGroup(userId: string, groupId: string, name: string) {
  const res = await db().prepare(`UPDATE groups SET name = ?3 WHERE id = ?2 AND ${IS_OWNER}`).bind(userId, groupId, name).run();
  return res.meta.changes > 0;
}

export type Invite = { id: string; createdBy: string; expiresAt: string; mine: boolean };

export async function listInvites(userId: string, groupId: string): Promise<Invite[] | null> {
  const { results } = await db()
    .prepare(
      `SELECT i.token_hash AS id, u.name AS createdBy, i.expires_at AS expiresAt, i.created_by = ?1 AS mine
       FROM (SELECT role FROM active_memberships WHERE user_id = ?1 AND group_id = ?2) me
       LEFT JOIN (invites i JOIN "user" u ON u.id = i.created_by) ON i.group_id = ?2 AND i.expires_at > ?3 AND (i.created_by = ?1 OR me.role = 'owner')
       ORDER BY i.expires_at DESC`,
    )
    .bind(userId, groupId, new Date().toISOString())
    .all<Omit<Invite, "mine"> & { id: string | null; mine: number }>();
  if (results.length === 0) return null;
  return results.flatMap((r) => (r.id ? [{ ...r, id: r.id, mine: r.mine === 1 }] : []));
}

export async function revokeInvite(userId: string, groupId: string, inviteId: string) {
  const res = await db()
    .prepare(
      `DELETE FROM invites WHERE token_hash = ?3 AND group_id = ?2
       AND EXISTS (SELECT 1 FROM active_memberships m WHERE m.user_id = ?1 AND m.group_id = ?2 AND (m.role = 'owner' OR invites.created_by = ?1))`,
    )
    .bind(userId, groupId, inviteId)
    .run();
  return res.meta.changes > 0;
}

type RemoveResult = "ok" | "forbidden" | "owner";

export type LeaveChoice = "keep" | "delete";

export async function removeMember(userId: string, groupId: string, targetId: string, choice: LeaveChoice | null): Promise<RemoveResult> {
  const [myRole, targetRole] = await Promise.all([roleOf(userId, groupId), roleOf(targetId, groupId)]);
  if (!myRole || !targetRole) return "forbidden";
  if (targetId !== userId && myRole !== "owner") return "forbidden";
  if (targetRole === "owner") return "owner";
  const now = new Date().toISOString();
  const albums =
    targetId === userId && choice === "keep"
      ? db().prepare("UPDATE albums SET kept = 1 WHERE owner_id = ? AND group_id = ? AND deleted_at IS NULL").bind(targetId, groupId)
      : targetId === userId && choice === "delete"
        ? db().prepare("UPDATE albums SET deleted_at = ? WHERE owner_id = ? AND group_id = ? AND deleted_at IS NULL").bind(now, targetId, groupId)
        : null;
  await db().batch([db().prepare("UPDATE memberships SET left_at = ? WHERE user_id = ? AND group_id = ?").bind(now, targetId, groupId), ...(albums ? [albums] : [])]);
  return "ok";
}

export async function deleteGroup(userId: string, groupId: string) {
  const res = await db().prepare(`UPDATE groups SET deleted_at = ?3 WHERE id = ?2 AND ${IS_OWNER}`).bind(userId, groupId, new Date().toISOString()).run();
  return res.meta.changes > 0;
}

const TRASHED_GROUP = `FROM groups g JOIN memberships m ON m.group_id = g.id AND m.user_id = ?1 AND m.role = 'owner' AND m.left_at IS NULL
  WHERE g.deleted_at IS NOT NULL AND g.deleted_at > ?2`;

export type TrashedGroup = { id: string; name: string; deletedAt: string; purgeAt: string };

export async function listTrashedGroups(userId: string): Promise<TrashedGroup[]> {
  const { results } = await db()
    .prepare(`SELECT g.id, g.name, g.deleted_at AS deletedAt ${TRASHED_GROUP} ORDER BY g.deleted_at DESC`)
    .bind(userId, keptSince())
    .all<Omit<TrashedGroup, "purgeAt">>();
  return results.map((r) => ({ ...r, purgeAt: purgeDate(r.deletedAt) }));
}

export async function restoreGroup(userId: string, groupId: string) {
  const res = await db()
    .prepare(`UPDATE groups SET deleted_at = NULL WHERE id = ?3 AND id IN (SELECT g.id ${TRASHED_GROUP})`)
    .bind(userId, keptSince(), groupId)
    .run();
  return res.meta.changes > 0;
}
