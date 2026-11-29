import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/api-guard";
import { isAdmin, loadAdminOverview } from "@/lib/server/admin";

export async function GET(req: Request) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  if (!(await isAdmin(user))) return new NextResponse(null, { status: 404 });
  return NextResponse.json(await loadAdminOverview(), { headers: { "Cache-Control": "no-store" } });
}
