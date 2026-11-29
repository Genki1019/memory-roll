import { NextResponse } from "next/server";
import { guardOrigin, requireUser } from "@/lib/server/api-guard";
import { claimGift, findGift } from "@/lib/server/addressees";

type Ctx = { params: Promise<{ token: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const denied = guardOrigin(req);
  if (denied) return denied;
  const gift = await findGift((await params).token);
  return gift ? NextResponse.json({ name: gift.groupName, addressee: gift.name }) : new NextResponse(null, { status: 404 });
}

export async function POST(req: Request, { params }: Ctx) {
  const { denied, user } = await requireUser(req);
  if (denied) return denied;
  const group = await claimGift(user.id, (await params).token);
  return group ? NextResponse.json(group) : new NextResponse(null, { status: 404 });
}
