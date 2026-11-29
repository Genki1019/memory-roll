import type { AlbumEntry } from "./stores/arrange";
import { TONES } from "./limits";
import type { Print } from "./stores/prints";
import type { AlbumDraft } from "./saved-album";
import { readWord, type Words } from "./stores/words";

export function toAlbumDraft(words: Words, entries: AlbumEntry[], printById: Map<string, Print>): AlbumDraft {
  return {
    title: words.albumTitle,
    tone: words.albumTone ?? TONES[0],
    opening: words.opening,
    closing: words.closing,
    items: entries.flatMap((e): AlbumDraft["items"] => {
      if (e.kind === "section") {
        return [
          {
            kind: "divider",
            id: e.id,
            title: readWord(words, { kind: "title", id: e.id }),
            subtitle: readWord(words, { kind: "subtitle", id: e.id }),
            tone: words.tones[e.id],
          },
        ];
      }
      const p = printById.get(e.id);
      return p ? [{ kind: "photo", id: p.id, orientation: p.orientation, note: readWord(words, { kind: "note", id: p.id }) }] : [];
    }),
  };
}
