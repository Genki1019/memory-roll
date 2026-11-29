import { DAY_MS } from "../days";
import { RETENTION_DAYS } from "../limits";

export function keptSince(now = Date.now()) {
  return new Date(now - RETENTION_DAYS * DAY_MS).toISOString();
}

export function purgeDate(deletedAt: string) {
  return new Date(Date.parse(deletedAt) + RETENTION_DAYS * DAY_MS).toISOString();
}
