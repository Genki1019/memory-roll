import { ALBUM_CAPACITY, WORD_LIMITS, isTone } from "../limits";
import { PHOTO_TYPES, type Audience } from "./album-storage";
import { SAFE_ID, type AlbumDraft } from "../saved-album";
import { cleanText } from "./text";

const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const MAX_ALBUM_BYTES = 90 * 1024 * 1024;

const text = (v: unknown, max: number) => cleanText(v, max) ?? "";

function parseDraft(raw: unknown): AlbumDraft | null {
  if (!raw || typeof raw !== "object") return null;
  const d = raw as Record<string, unknown>;
  if (!Array.isArray(d.items) || d.items.length === 0 || d.items.length > ALBUM_CAPACITY) return null;
  const tone = isTone(d.tone) ? d.tone : 1;
  const items: AlbumDraft["items"] = [];
  for (const v of d.items as Record<string, unknown>[]) {
    if (!v || typeof v.id !== "string" || !SAFE_ID.test(v.id)) return null;
    if (v.kind === "divider") {
      items.push({ kind: "divider", id: v.id, title: text(v.title, WORD_LIMITS.title), subtitle: text(v.subtitle, WORD_LIMITS.subtitle), tone: isTone(v.tone) ? v.tone : undefined });
    } else if (v.kind === "photo") {
      const orientation = v.orientation === "landscape" ? "landscape" : "portrait";
      items.push({ kind: "photo", id: v.id, orientation, note: text(v.note, WORD_LIMITS.note) });
    } else return null;
  }
  const title = text(d.title, WORD_LIMITS.albumTitle);
  if (!title) return null;
  return {
    title,
    tone,
    opening: text(d.opening, WORD_LIMITS.opening),
    closing: text(d.closing, WORD_LIMITS.closing),
    items,
  };
}

export function parseAudience(kind: FormDataEntryValue | null, to: FormDataEntryValue | null): Audience | null {
  if (kind !== "people") return { kind: "group" };
  try {
    const ids: unknown = typeof to === "string" ? JSON.parse(to) : null;
    if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string" && SAFE_ID.test(id))) return null;
    return { kind: "people", to: ids };
  } catch {
    return null;
  }
}

export async function readAlbumForm(req: Request) {
  const length = Number(req.headers.get("content-length"));
  if (!length || length > MAX_ALBUM_BYTES) return null;
  const form = await req.formData().catch(() => null);
  const meta = form?.get("meta");
  let draft: AlbumDraft | null = null;
  try {
    draft = typeof meta === "string" ? parseDraft(JSON.parse(meta)) : null;
  } catch {
    draft = null;
  }
  if (!form || !draft) return null;

  const photos = new Map<string, File>();
  let total = 0;
  for (const it of draft.items) {
    if (it.kind !== "photo") continue;
    const file = form.get(`photo:${it.id}`);
    if (!(file instanceof File) || !PHOTO_TYPES[file.type] || file.size > MAX_PHOTO_BYTES) return null;
    total += file.size;
    if (total > MAX_ALBUM_BYTES) return null;
    photos.set(it.id, file);
  }
  const group = form.get("group");
  const audience = parseAudience(form.get("audience"), form.get("to"));
  if (!audience) return null;
  return { draft, photos, audience, groupId: typeof group === "string" && SAFE_ID.test(group) ? group : null };
}
