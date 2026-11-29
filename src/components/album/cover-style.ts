import type { Tone } from "@/lib/limits";

export const coverStyle = (tone: Tone | null | undefined) =>
  tone
    ? ({
        "--c-cover": `var(--c-album-${tone})`,
        "--c-cover-edge": `color-mix(in srgb, var(--c-album-${tone}) 82%, var(--c-ink))`,
      } as React.CSSProperties)
    : undefined;
