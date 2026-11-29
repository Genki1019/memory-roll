import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/api-guard";
import { restoreGroup } from "@/lib/server/groups";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  return (await restoreGroup(user.id, (await params).id)) ? new NextResponse(null, { status: 204 }) : new NextResponse(null, { status: 404 });
}
