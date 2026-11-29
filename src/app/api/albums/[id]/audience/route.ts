import { NextResponse } from "next/server";
import { readJson, requireUser } from "@/lib/server/api-guard";
import { parseAudience } from "@/lib/server/album-form";
import { changeAudience } from "@/lib/server/album-storage";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const body = await readJson<{ audience: unknown; to: unknown }>(req);
  const audience = parseAudience(typeof body?.audience === "string" ? body.audience : null, JSON.stringify(body?.to ?? null));
  if (!audience) return NextResponse.json({ error: "invalid audience" }, { status: 400 });
  const album = await changeAudience(user, (await params).id, audience);
  return album ? NextResponse.json(album) : new NextResponse(null, { status: 404 });
}
