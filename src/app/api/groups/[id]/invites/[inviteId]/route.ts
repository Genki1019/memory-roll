import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/api-guard";
import { revokeInvite } from "@/lib/server/groups";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string; inviteId: string }> }) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const { id, inviteId } = await params;
  return (await revokeInvite(user.id, id, inviteId)) ? new NextResponse(null, { status: 204 }) : new NextResponse(null, { status: 404 });
}
