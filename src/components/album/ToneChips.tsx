import { TONES, type Tone } from "@/lib/limits";
import s from "./tone-chips.module.css";

const NAMES: Record<Tone, string> = { 1: "さくら", 2: "ミント", 3: "レモン", 4: "ミルクティー", 5: "そら", 6: "ラベンダー" };

type Props = { value: Tone | null; onChange: (tone: Tone) => void; label: string };

export function ToneChips({ value, onChange, label }: Props) {
  return (
    <div className={s.chips} role="radiogroup" aria-label={label}>
      {TONES.map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={value === t}
          aria-label={NAMES[t]}
          className={s.chip}
          style={{ "--chip": `var(--c-album-${t})` } as React.CSSProperties}
          onClick={() => onChange(t)}
        />
      ))}
    </div>
  );
}
