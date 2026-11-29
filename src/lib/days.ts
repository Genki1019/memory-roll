export const DAY_MS = 86_400_000;

export function daysUntil(iso: string) {
  return Math.max(0, Math.ceil((Date.parse(iso) - Date.now()) / DAY_MS));
}
