import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/api-guard";
import { deleteAddressee } from "@/lib/server/addressees";

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string; addresseeId: string }> }) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const { id, addresseeId } = await params;
  return (await deleteAddressee(user.id, id, addresseeId)) ? new NextResponse(null, { status: 204 }) : new NextResponse(null, { status: 404 });
}
