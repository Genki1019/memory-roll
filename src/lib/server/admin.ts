import { getCloudflareContext } from "@opennextjs/cloudflare";
import { db, setting, type User } from "./auth";

function rootAdmins() {
  return (setting(getCloudflareContext().env, "ADMIN_EMAILS") ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export async function isAdmin(user: User | null) {
  if (!user) return false;
  const email = user.email.toLowerCase();
  if (rootAdmins().includes(email)) return true;
  return (await db().prepare("SELECT 1 FROM admins WHERE email = ?").bind(email).first()) !== null;
}

export type Admin = { email: string; root: boolean };

export async function listAdmins(): Promise<Admin[]> {
  const { results } = await db().prepare("SELECT email FROM admins ORDER BY created_at").all<{ email: string }>();
  const roots = rootAdmins();
  return [...roots.map((email) => ({ email, root: true })), ...results.filter((r) => !roots.includes(r.email)).map((r) => ({ email: r.email, root: false }))];
}

export async function setGroupAddressees(groupId: string, on: boolean) {
  const res = await db().prepare("UPDATE groups SET addressees = ? WHERE id = ? AND deleted_at IS NULL").bind(on ? 1 : 0, groupId).run();
  return res.meta.changes > 0;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function addAdmin(by: User, raw: unknown) {
  const email = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (!EMAIL.test(email) || email.length > 254) return false;
  await db().prepare("INSERT OR IGNORE INTO admins (email, added_by, created_at) VALUES (?, ?, ?)").bind(email, by.id, new Date().toISOString()).run();
  return true;
}

export async function removeAdmin(raw: string) {
  const email = raw.trim().toLowerCase();
  if (rootAdmins().includes(email)) return false;
  const res = await db().prepare("DELETE FROM admins WHERE email = ?").bind(email).run();
  return res.meta.changes > 0;
}

type MemberRow = { groupId: string; groupName: string; userId: string; name: string; email: string; role: "owner" | "member"; joinedAt: string };
type InviteRow = { groupId: string; createdBy: string; expiresAt: string };
type AddresseeRow = { groupId: string; id: string; name: string; createdBy: string; linkExpiresAt: string | null };

export type AdminOverview = {
  admins: Admin[];
  groups: { id: string; name: string; useAddressees: boolean; members: Omit<MemberRow, "groupId" | "groupName">[]; invites: Omit<InviteRow, "groupId">[]; addressees: Omit<AddresseeRow, "groupId">[] }[];
  loners: { userId: string; name: string; email: string }[];
};

export async function loadAdminOverview(): Promise<AdminOverview> {
  const now = new Date().toISOString();
  const [members, invites, groups, loners, addressees] = await Promise.all([
    db()
      .prepare(
        'SELECT m.group_id AS groupId, g.name AS groupName, u.id AS userId, u.name, u.email, m.role, m.created_at AS joinedAt FROM active_memberships m JOIN groups g ON g.id = m.group_id JOIN "user" u ON u.id = m.user_id ORDER BY m.created_at',
      )
      .all<MemberRow>(),
    db()
      .prepare('SELECT i.group_id AS groupId, u.name AS createdBy, i.expires_at AS expiresAt FROM invites i JOIN "user" u ON u.id = i.created_by WHERE i.expires_at > ? ORDER BY i.expires_at')
      .bind(now)
      .all<InviteRow>(),
    db().prepare("SELECT id, name, addressees AS useAddressees FROM groups WHERE deleted_at IS NULL ORDER BY created_at").all<{ id: string; name: string; useAddressees: number }>(),
    db()
      .prepare('SELECT u.id AS userId, u.name, u.email FROM "user" u WHERE NOT EXISTS (SELECT 1 FROM active_memberships m WHERE m.user_id = u.id) ORDER BY u.createdAt')
      .all<AdminOverview["loners"][number]>(),
    db()
      .prepare(
        `SELECT d.group_id AS groupId, d.id, d.name, u.name AS createdBy, CASE WHEN d.expires_at > ? THEN d.expires_at END AS linkExpiresAt
         FROM addressees d JOIN groups g ON g.id = d.group_id AND g.deleted_at IS NULL JOIN "user" u ON u.id = d.created_by ORDER BY d.created_at`,
      )
      .bind(now)
      .all<AddresseeRow>(),
  ]);
  return {
    groups: groups.results.map((g) => ({
      ...g,
      useAddressees: g.useAddressees === 1,
      members: members.results
        .filter((m) => m.groupId === g.id)
        .map((m) => ({ userId: m.userId, name: m.name, email: m.email, role: m.role, joinedAt: m.joinedAt })),
      invites: invites.results.filter((i) => i.groupId === g.id).map((i) => ({ createdBy: i.createdBy, expiresAt: i.expiresAt })),
      addressees: addressees.results.filter((d) => d.groupId === g.id).map((d) => ({ id: d.id, name: d.name, createdBy: d.createdBy, linkExpiresAt: d.linkExpiresAt })),
    })),
    loners: loners.results,
    admins: await listAdmins(),
  };
}
