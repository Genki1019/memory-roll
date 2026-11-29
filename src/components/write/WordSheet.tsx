"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import album from "@/components/album/album.module.css";
import { ToneChips } from "@/components/album/ToneChips";
import { spring } from "@/lib/motion-tokens";
import { WORD_LIMITS, setSectionTone, useWords, writeWord, type WordTarget } from "@/lib/stores/words";
import s from "./word-sheet.module.css";
import { useModal } from "@/lib/use-modal";

const MULTILINE = new Set<WordTarget["kind"]>(["opening", "closing"]);

const SHEET_LABEL: Record<WordTarget["kind"], string> = {
  note: "チェキにひとこと",
  title: "章のタイトル",
  subtitle: "章のサブタイトル",
  albumTitle: "アルバムの名前",
  opening: "はじめのことば",
  closing: "おわりのことば",
};

export function WordSheet({ target, initial, onClose }: { target: WordTarget; initial: string; onClose: () => void }) {
  useModal(true, onClose);
  const reduce = useReducedMotion();
  const { tones } = useWords();
  const [draft, setDraft] = useState(initial);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const multiline = MULTILINE.has(target.kind);

  useEffect(() => inputRef.current?.focus(), []);

  const commit = () => {
    writeWord(target, draft);
    onClose();
  };

  return (
    <>
      <motion.div
        key="scrim"
        className={s.scrim}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduce ? 0 : 0.2 }}
        onClick={onClose}
      />
      <motion.form
        key="sheet"
        className={s.sheet}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={reduce ? { duration: 0 } : spring.cameraLift}
        onSubmit={(e) => {
          e.preventDefault();
          commit();
        }}
      >
        <label className={s.sheetLabel} htmlFor="word">
          {SHEET_LABEL[target.kind]}
        </label>
        <textarea
          id="word"
          ref={inputRef}
          className={`${album.hand} ${s.input}`}
          value={draft}
          maxLength={WORD_LIMITS[target.kind]}
          rows={multiline ? 3 : 1}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !multiline) {
              e.preventDefault();
              commit();
            }
          }}
        />
        {"id" in target && (target.kind === "title" || target.kind === "subtitle") ? (
          <ToneChips label="カードの色" value={tones[target.id] ?? null} onChange={(t) => setSectionTone(target.id, t)} />
        ) : null}
        <div className={s.sheetFoot}>
          <span className={s.counter}>
            {draft.length} / {WORD_LIMITS[target.kind]}
          </span>
          <button type="button" className={s.cancel} onClick={onClose}>
            やめる
          </button>
          <button type="submit" className={s.submit}>
            書き入れる
          </button>
        </div>
      </motion.form>
    </>
  );
}
