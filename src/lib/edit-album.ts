import { setAlbumEntries } from "./stores/arrange";
import { clearPrints, addPrints } from "./stores/prints";
import { photoUrl, type SavedAlbum } from "./saved-album";
import { replaceWords, subtitleKey, type Words } from "./stores/words";

export function startEditing(album: SavedAlbum) {
  const notes: Record<string, string> = {};
  const tones: Words["tones"] = {};
  for (const it of album.items) {
    if (it.kind === "photo") {
      notes[it.id] = it.note;
    } else {
      notes[it.id] = it.title;
      notes[subtitleKey(it.id)] = it.subtitle;
      if (it.tone) tones[it.id] = it.tone;
    }
  }

  clearPrints();
  addPrints(album.items.flatMap((it) => (it.kind === "photo" ? [{ id: it.id, src: photoUrl(album.id, it.file), orientation: it.orientation }] : [])));
  setAlbumEntries(album.items.map((it) => ({ kind: it.kind === "photo" ? "print" : "section", id: it.id })));
  replaceWords({
    notes,
    albumTitle: album.title,
    opening: album.opening,
    closing: album.closing ?? "",
    albumTone: album.tone,
    tones,
    editingId: album.id,
    send: { groupId: album.groupId, audience: album.audience, to: album.to },
  });
}
