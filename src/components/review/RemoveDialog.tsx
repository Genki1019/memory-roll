"use client";

import s from "./review-album.module.css";
import { useModal } from "@/lib/use-modal";

type Props = { title: string; isDeleting: boolean; failed?: boolean; onCancel: () => void; onConfirm: () => void };

export function RemoveDialog({ title, isDeleting, failed, onCancel, onConfirm }: Props) {
  useModal(true, onCancel);
  return (
    <div className={s.scrim} onClick={onCancel}>
      <div className={s.dialog} role="alertdialog" aria-modal aria-labelledby="remove-title" onClick={(e) => e.stopPropagation()}>
        <p id="remove-title" className={s.dialogTitle}>
          「{title}」をくずかごに入れますか？
        </p>
        <p className={s.dialogText}>みんなの棚から消えます。30日のあいだは、棚の下のくずかごから戻せます。過ぎると写真と言葉はすべて消えます。</p>
        {failed ? (
          <p className={s.dialogText} role="alert">
            入れられませんでした。少し待ってからもう一度お試しください。
          </p>
        ) : null}
        <div className={s.dialogFoot}>
          <button type="button" className={s.ghost} onClick={onCancel}>
            やめる
          </button>
          <button type="button" className={s.danger} onClick={onConfirm} disabled={isDeleting}>
            {isDeleting ? "入れています…" : "くずかごに入れる"}
          </button>
        </div>
      </div>
    </div>
  );
}
