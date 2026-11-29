import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/server/api-guard";
import { loadAdminOverview } from "@/lib/server/admin";

export async function GET(req: Request) {
  const { denied } = await requireAdmin(req);
  if (denied) return denied;
  return NextResponse.json(await loadAdminOverview(), { headers: { "Cache-Control": "no-store" } });
}
