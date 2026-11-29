export function cleanText(v: unknown, max: number) {
  const s = typeof v === "string" ? v.trim().slice(0, max) : "";
  return s || null;
}
