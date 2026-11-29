import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/api-guard";
import { listMembers } from "@/lib/server/groups";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const members = await listMembers(user.id, (await params).id);
  return members ? NextResponse.json(members) : new NextResponse(null, { status: 404 });
}
