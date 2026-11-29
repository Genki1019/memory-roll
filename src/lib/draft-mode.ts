import { useMemo } from "react";
import { DRAFT_LIMIT } from "./limits";
import { api } from "./routes";
import { useWords } from "./stores/words";

export type DraftMode = { kind: "new" } | { kind: "edit"; albumId: string };

export const NEW_DRAFT: DraftMode = { kind: "new" };
export const editMode = (albumId: string): DraftMode => ({ kind: "edit", albumId });
export const modeOf = (editingId: string | null): DraftMode => (editingId ? editMode(editingId) : NEW_DRAFT);

export function useDraftMode() {
  const { editingId } = useWords();
  return useMemo(() => modeOf(editingId), [editingId]);
}

export const sendsGroup = (mode: DraftMode) => mode.kind === "new";

export function saveRequest(mode: DraftMode) {
  return mode.kind === "edit" ? { url: api.album(mode.albumId), method: "PUT" } : { url: api.albums, method: "POST" };
}

const COPY = {
  new: {
    film: "作りかけ",
    resume: "作る",
    finish: "完成",
    send: "送る",
    sending: "とじています…",
    full: `作りかけは${DRAFT_LIMIT}つまでです。棚のフィルムを仕上げるか、くずかごへ捨ててから作ってください`,
    leave: {
      title: "作りかけを保存しますか？",
      text: "保存すると、棚のフィルムから続きを作れます。保存はこの端末の中だけで、ログアウトすると消えます。",
      discard: "保存しないで棚へ",
      keep: "保存して棚へ",
      placeholder: "例：おばあちゃんへ",
    },
  },
  edit: {
    film: "手直し",
    resume: "直す",
    finish: "保存する",
    send: "この内容で保存",
    sending: "保存しています…",
    full: `作りかけは${DRAFT_LIMIT}つまでです。棚のフィルムを仕上げるか、くずかごへ捨ててから直してください`,
    leave: {
      title: "直しかけを保存しますか？",
      text: "保存すると、棚のフィルムから続きを直せます。渡した人には、「保存する」まで元のアルバムが見えます。",
      discard: "捨てて棚へ",
      keep: "保存して棚へ",
      placeholder: "例：写真を足す",
    },
  },
};

export const copyOf = (mode: DraftMode) => COPY[mode.kind];
