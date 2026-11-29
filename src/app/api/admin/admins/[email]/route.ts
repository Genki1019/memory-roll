import { NextResponse } from "next/server";
import { requireUser } from "@/lib/server/api-guard";
import { isAdmin, removeAdmin } from "@/lib/server/admin";

export async function DELETE(req: Request, { params }: { params: Promise<{ email: string }> }) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  if (!(await isAdmin(user))) return new NextResponse(null, { status: 404 });
  const email = decodeURIComponent((await params).email);
  if (email.trim().toLowerCase() === user.email.toLowerCase()) return new NextResponse(null, { status: 409 });
  return (await removeAdmin(email)) ? new NextResponse(null, { status: 204 }) : new NextResponse(null, { status: 404 });
}
