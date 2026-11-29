import { useEffect, useRef, useState } from "react";
import { setAlbumEntries } from "@/lib/stores/arrange";
import { cleanPhoto } from "@/lib/clean-photo";
import { discardDraft } from "@/lib/stores/draft";
import type { ShelfAlbum } from "@/lib/album-types";
import { setOpenedAlbum } from "@/lib/stores/opened-album";
import { clearPrints, type Print } from "@/lib/stores/prints";
import { toShelfAlbum, type AlbumDraft, type SavedAlbum } from "@/lib/saved-album";
import { addSavedAlbum, loadSavedAlbums } from "@/lib/stores/saved-albums";
import { clearWords, type Words } from "@/lib/stores/words";
import { saveRequest, sendsGroup, type DraftMode } from "@/lib/draft-mode";
import { request } from "@/lib/api-client";

type Status = "idle" | "saving" | "error";

async function toForm(draft: AlbumDraft, send: Words["send"], sendsGroup: boolean, printById: Map<string, Print>) {
  const form = new FormData();
  form.append("meta", JSON.stringify(draft));
  if (sendsGroup && send.groupId) form.append("group", send.groupId);
  form.append("audience", send.audience);
  if (send.audience === "people") form.append("to", JSON.stringify(send.to));
  for (const it of draft.items) {
    if (it.kind !== "photo") continue;
    form.append(`photo:${it.id}`, await cleanPhoto(printById.get(it.id)!.src), it.id);
  }
  return form;
}

export function useSaveAlbum(mode: DraftMode) {
  const [status, setStatus] = useState<Status>("idle");
  const [closing, setClosing] = useState<ShelfAlbum | null>(null);
  const done = useRef(false);
  const isBusy = status === "saving" || closing !== null;

  useEffect(() => {
    void loadSavedAlbums();
    return () => {
      if (!done.current) return;
      clearPrints();
      clearWords();
      setAlbumEntries([]);
    };
  }, []);

  const save = async (draft: AlbumDraft, send: Words["send"], printById: Map<string, Print>) => {
    if (isBusy || !send.groupId) return false;
    setStatus("saving");
    try {
      const { url, method } = saveRequest(mode);
      const body = await toForm(draft, send, sendsGroup(mode), printById);
      const res = await request(url, { method, body });
      if (!res?.ok) throw new Error(String(res?.status));
      void discardDraft();
      const album = toShelfAlbum((await res.json()) as SavedAlbum);
      addSavedAlbum(album);
      setOpenedAlbum(album);
      done.current = true;
      setClosing(album);
      return true;
    } catch {
      setStatus("error");
      return false;
    }
  };


  return { status, closing, isBusy, save };
}
