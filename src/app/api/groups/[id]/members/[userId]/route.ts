import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/api-guard";
import { removeMember, type LeaveChoice } from "@/lib/server/groups";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string; userId: string }> }) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const { id, userId } = await params;
  const albums = new URL(req.url).searchParams.get("albums");
  const choice: LeaveChoice | null = albums === "keep" || albums === "delete" ? albums : null;
  if (userId === user.id && !choice) return NextResponse.json({ error: "albums=keep|delete" }, { status: 400 });
  const result = await removeMember(user.id, id, userId, choice);
  if (result === "ok") return new NextResponse(null, { status: 204 });
  return new NextResponse(null, { status: result === "owner" ? 409 : 403 });
}
