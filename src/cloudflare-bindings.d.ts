import type { D1Database as D1, Fetcher as F, R2Bucket as R2 } from "@cloudflare/workers-types";

declare global {
  type D1Database = D1;
  type R2Bucket = R2;
  type Fetcher = F;
}
