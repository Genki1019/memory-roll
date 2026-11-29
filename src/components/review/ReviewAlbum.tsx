"use client";

import { AnimatePresence } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Album } from "@/components/album/Album";
import { ToneChips } from "@/components/album/ToneChips";
import { AlbumClosing } from "@/components/shelf/AlbumClosing";
import { toAlbumDraft } from "@/lib/album-draft";
import { useAlbumEntries } from "@/lib/stores/arrange";
import type { ShelfAlbum } from "@/lib/album-types";
import { setOpenedAlbum } from "@/lib/stores/opened-album";
import { usePrints } from "@/lib/stores/prints";
import { routes } from "@/lib/routes";
import { periodOf, toPages } from "@/lib/saved-album";
import { setAlbumTone, setSendTo, useWords } from "@/lib/stores/words";
import { StepHeader } from "@/components/flow/StepHeader";
import step from "@/components/album/step.module.css";
import { SendSheet } from "./SendSheet";
import { useSaveAlbum } from "./use-save-album";
import s from "./review-album.module.css";
import { copyOf, useDraftMode } from "@/lib/draft-mode";

export function ReviewAlbum() {
  const prints = usePrints();
  const entries = useAlbumEntries();
  const words = useWords();
  const mode = useDraftMode();
  const copy = copyOf(mode);
  const { status, closing, isBusy, save } = useSaveAlbum(mode);
  const [sending, setSending] = useState(false);

  const printById = useMemo(() => new Map(prints.map((p) => [p.id, p])), [prints]);
  const draft = useMemo(() => toAlbumDraft(words, entries, printById), [entries, printById, words]);
  const hasTitle = draft.title.trim() !== "";

  const preview = useMemo<ShelfAlbum>(
    () => ({
      id: "draft",
      title: draft.title,
      period: periodOf(new Date().toISOString()),
      tone: draft.tone,
      audience: words.send.audience,
      content: {
        pages: toPages(draft.items, (id) => printById.get(id)?.src ?? ""),
        title: draft.title,
        opening: draft.opening,
        closing: draft.closing,
      },
    }),
    [draft, printById, words.send.audience],
  );

  useEffect(() => {
    if (!closing) setOpenedAlbum(preview);
  }, [preview, closing]);

  const finish = async () => {
    if (await save(draft, words.send, printById)) setSending(false);
  };

  if (draft.items.length === 0 && !closing) {
    return (
      <div className={s.empty}>
        <p>まだアルバムにチェキが並んでいません。</p>
        <Link href={routes.step(mode, "arrange")} className={s.ghost}>
          アルバムに並べる
        </Link>
      </div>
    );
  }

  return (
    <>
      <Album isPreview className={step.step} />
      <StepHeader
        step="confirm"
        empty={false}
        next={
          <button type="button" className={step.next} onClick={() => setSending(true)} disabled={isBusy || !hasTitle}>
            {copy.finish}
          </button>
        }
      />
      <div className={s.panel}>
        <span className={s.panelLabel}>表紙の色</span>
        <ToneChips label="表紙の色" value={draft.tone} onChange={setAlbumTone} />
      </div>
      {!hasTitle ? (
        <p className={s.hint}>
          表紙の内側に<Link href={routes.step(mode, "write")}>アルバムの名前</Link>を書くと完成できます。
        </p>
      ) : null}
      {status === "error" ? (
        <p className={s.error} role="alert">
          うまくいきませんでした。もう一度お試しください。
        </p>
      ) : null}
      <AnimatePresence>
        {sending ? (
          <SendSheet
            key="send"
            value={words.send}
            mode={mode}
            busy={status === "saving"}
            failed={status === "error"}
            onChange={setSendTo}
            onSend={finish}
            onClose={() => !isBusy && setSending(false)}
          />
        ) : null}
      </AnimatePresence>
      {closing ? createPortal(<AlbumClosing album={closing} />, document.body) : null}
    </>
  );
}
