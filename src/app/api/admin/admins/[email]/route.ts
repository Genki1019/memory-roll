import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/server/api-guard";
import { removeAdmin } from "@/lib/server/admin";

export async function DELETE(req: Request, { params }: { params: Promise<{ email: string }> }) {
  const { denied, user } = await requireAdmin(req);
  if (denied) return denied;
  const email = decodeURIComponent((await params).email);
  if (email.trim().toLowerCase() === user.email.toLowerCase()) return new NextResponse(null, { status: 409 });
  return (await removeAdmin(email)) ? new NextResponse(null, { status: 204 }) : new NextResponse(null, { status: 404 });
}
