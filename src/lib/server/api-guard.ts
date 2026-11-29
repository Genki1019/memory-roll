import { NextResponse } from "next/server";
import { isAdmin } from "./admin";
import { currentUser } from "./auth";

export function guardOrigin(req: Request) {
  if (req.method === "GET" || req.method === "HEAD") return null;
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host")) return new NextResponse(null, { status: 403 });
  return null;
}

export async function readJson<T extends object>(req: Request): Promise<Partial<T> | null> {
  return req.json().catch(() => null);
}

export async function requireUser(req: Request) {
  const denied = guardOrigin(req);
  if (denied) return { denied, user: null } as const;
  const user = await currentUser();
  if (!user) return { denied: new NextResponse(null, { status: 401 }), user: null } as const;
  return { denied: null, user } as const;
}

export async function requireAdmin(req: Request) {
  const result = await requireUser(req);
  if (result.denied || (await isAdmin(result.user))) return result;
  return { denied: new NextResponse(null, { status: 404 }), user: null } as const;
}
