import type { DraftMode } from "./draft-mode";

export type Step = "arrange" | "write" | "confirm";

export const routes = {
  shelf: "/",
  groups: "/groups",
  login: (next: string) => `/login?next=${encodeURIComponent(next)}`,
  join: (token: string) => `/join/${token}`,
  gift: (token: string) => `/gift/${token}`,
  album: (id: string) => `/albums/${id}`,
  step: (mode: DraftMode, step: Step) => (mode.kind === "edit" ? `/albums/${mode.albumId}/edit/${step}` : `/albums/new/${step}`),
};

const seg = encodeURIComponent;

export const api = {
  me: "/api/me",
  albums: "/api/albums",
  album: (id: string) => `/api/albums/${seg(id)}`,
  albumAudience: (id: string) => `/api/albums/${seg(id)}/audience`,
  albumRestore: (id: string) => `/api/albums/${seg(id)}/restore`,
  albumsTrash: "/api/albums/trash",
  groups: "/api/groups",
  group: (id: string) => `/api/groups/${seg(id)}`,
  groupRestore: (id: string) => `/api/groups/${seg(id)}/restore`,
  groupsTrash: "/api/groups/trash",
  members: (groupId: string) => `/api/groups/${seg(groupId)}/members`,
  member: (groupId: string, userId: string) => `/api/groups/${seg(groupId)}/members/${seg(userId)}`,
  invites: (groupId: string) => `/api/groups/${seg(groupId)}/invites`,
  invite: (groupId: string, inviteId: string) => `/api/groups/${seg(groupId)}/invites/${seg(inviteId)}`,
  inviteToken: (token: string) => `/api/invites/${seg(token)}`,
  addressees: (groupId: string) => `/api/groups/${seg(groupId)}/addressees`,
  addressee: (groupId: string, id: string) => `/api/groups/${seg(groupId)}/addressees/${seg(id)}`,
  adminGroup: (id: string) => `/api/admin/groups/${seg(id)}`,
  addresseeLink: (id: string) => `/api/admin/addressees/${seg(id)}/link`,
  giftToken: (token: string) => `/api/gifts/${seg(token)}`,
  admins: "/api/admin/admins",
  admin: (email: string) => `/api/admin/admins/${seg(email)}`,
};
