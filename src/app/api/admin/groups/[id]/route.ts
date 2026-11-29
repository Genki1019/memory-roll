import { NextResponse } from "next/server";
import { readJson, requireAdmin } from "@/lib/server/api-guard";
import { setGroupAddressees } from "@/lib/server/admin";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied } = await requireAdmin(req);
  if (denied) return denied;
  const body = await readJson<{ useAddressees: unknown }>(req);
  if (typeof body?.useAddressees !== "boolean") return NextResponse.json({ error: "invalid flag" }, { status: 400 });
  return (await setGroupAddressees((await params).id, body.useAddressees)) ? new NextResponse(null, { status: 204 }) : new NextResponse(null, { status: 404 });
}
