import { NextResponse } from "next/server";
import { readJson, requireUser } from "@/lib/server/api-guard";
import { isAdmin, setGroupAddressees } from "@/lib/server/admin";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  if (!(await isAdmin(user))) return new NextResponse(null, { status: 404 });
  const body = await readJson<{ useAddressees: unknown }>(req);
  if (typeof body?.useAddressees !== "boolean") return NextResponse.json({ error: "invalid flag" }, { status: 400 });
  return (await setGroupAddressees((await params).id, body.useAddressees)) ? new NextResponse(null, { status: 204 }) : new NextResponse(null, { status: 404 });
}
