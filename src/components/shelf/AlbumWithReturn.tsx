"use client";

import { useRouter } from "next/navigation";
import { api, routes } from "@/lib/routes";
import { useState } from "react";
import { AnimatePresence } from "motion/react";
import { SendSheet } from "@/components/review/SendSheet";
import { setOpenedAlbum } from "@/lib/stores/opened-album";
import { toShelfAlbum, type SavedAlbum } from "@/lib/saved-album";
import { addSavedAlbum } from "@/lib/stores/saved-albums";
import type { SendTo } from "@/lib/stores/words";
import { createPortal } from "react-dom";
import { Album } from "@/components/album/Album";
import { sampleAlbums } from "@/lib/sample-albums";
import { ensureDraftRoom, ensureEditDraft } from "@/lib/stores/draft";
import { ShelfNotice } from "./ShelfNotice";
import { useMe } from "@/lib/stores/me";
import { useOpenedAlbum } from "@/lib/stores/opened-album";
import { RemoveDialog } from "@/components/review/RemoveDialog";
import { throwAway } from "@/lib/stores/trash";
import { AlbumClosing } from "./AlbumClosing";
import s from "./album-closing.module.css";
import { sendJson } from "@/lib/api-client";
import { editMode } from "@/lib/draft-mode";

export function AlbumWithReturn() {
  const album = useOpenedAlbum() ?? sampleAlbums[0];
  const router = useRouter();
  const [closing, setClosing] = useState(false);
  const { me } = useMe();
  const owner = !!album.source && album.source.ownerId === me?.user.id;
  const [send, setSend] = useState<SendTo | null>(null);
  const [sendStatus, setSendStatus] = useState<"idle" | "busy" | "error">("idle");

  const openSend = () => {
    if (!album.source) return;
    setSendStatus("idle");
    setSend({ groupId: album.source.groupId, audience: album.source.audience, to: album.source.to });
  };

  const saveSend = async () => {
    if (!send || !album.source) return;
    setSendStatus("busy");
    const res = await sendJson(api.albumAudience(album.id), "PATCH", { audience: send.audience, to: send.to });
    if (!res?.ok) return setSendStatus("error");
    const next = toShelfAlbum((await res.json()) as SavedAlbum);
    addSavedAlbum(next);
    setOpenedAlbum(next);
    setSend(null);
  };

  const [trashing, setTrashing] = useState<"ask" | "busy" | "error" | null>(null);

  const trash = async () => {
    setTrashing("busy");
    if (!(await throwAway(album.id))) return setTrashing("error");
    router.push(routes.shelf);
  };

  const edit = async () => {
    if (!album.source) return;
    if (!(await ensureDraftRoom(editMode(album.id)))) return;
    await ensureEditDraft(album.source);
    router.push(routes.step(editMode(album.id), "arrange"));
  };

  return (
    <>
      <Album className={s.withTools} />
      <button type="button" className={s.back} onClick={() => setClosing(true)} disabled={closing}>
        棚へ
      </button>
      {owner ? (
        <div className={s.ownerTools}>
          <button type="button" className={s.tool} onClick={openSend} disabled={closing}>
            わたす人
          </button>
          <button type="button" className={s.tool} onClick={() => void edit()} disabled={closing}>
            編集
          </button>
          <button type="button" className={s.tool} onClick={() => setTrashing("ask")} disabled={closing}>
            くずかごへ
          </button>
        </div>
      ) : null}
      {trashing ? (
        <RemoveDialog title={album.title} isDeleting={trashing === "busy"} failed={trashing === "error"} onCancel={() => trashing !== "busy" && setTrashing(null)} onConfirm={() => void trash()} />
      ) : null}
      <AnimatePresence>
        {send ? (
          <SendSheet
            key="send"
            value={send}
            mode={editMode(album.id)}
            busy={sendStatus === "busy"}
            failed={sendStatus === "error"}
            onChange={setSend}
            onSend={saveSend}
            onClose={() => sendStatus !== "busy" && setSend(null)}
          />
        ) : null}
      </AnimatePresence>
      <ShelfNotice />
      {closing ? createPortal(<AlbumClosing album={album} />, document.body) : null}
    </>
  );
}
