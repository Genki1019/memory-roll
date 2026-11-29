import { readdirSync, readFileSync } from "node:fs";
import { vi } from "vitest";
import { getPlatformProxy } from "wrangler";
import type { User } from "@/lib/server/auth";
import { photoPrefix } from "@/lib/server/photo-keys";

const state: { env: CloudflareEnv | null; user: User | null } = { env: null, user: null };

vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => ({ env: state.env }) }));
vi.mock("@/lib/server/auth", async (original) => ({
  ...(await original<typeof import("@/lib/server/auth")>()),
  currentUser: async () => state.user,
}));

let dispose: (() => Promise<void>) | null = null;

export async function startPlatform() {
  const proxy = await getPlatformProxy<CloudflareEnv>({ persist: false, envFiles: [] });
  state.env = proxy.env;
  dispose = proxy.dispose;
  for (const file of readdirSync("migrations").sort()) {
    const sql = readFileSync(`migrations/${file}`, "utf8").replace(/--.*$/gm, "");
    for (const stmt of sql.split(";").map((s) => s.trim()).filter(Boolean)) await proxy.env.DB.prepare(stmt).run();
  }
}

export function setEnv(values: Record<string, string>) {
  Object.assign(state.env as unknown as Record<string, string>, values);
}

export function db() {
  return state.env!.DB;
}

export function env() {
  return state.env!;
}

export async function stopPlatform() {
  await dispose?.();
}

export function signIn(user: User | null) {
  state.user = user;
}

export async function as<T>(user: User | null, run: () => Promise<T>) {
  signIn(user);
  return run();
}

export async function createUser(name: string): Promise<User> {
  const id = `us-${crypto.randomUUID()}`;
  const email = `${id}@example.test`;
  const now = new Date().toISOString();
  await state.env!.DB.prepare('INSERT INTO "user" (id, name, email, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)').bind(id, name, email, now, now).run();
  return { id, displayName: name, email };
}

const ORIGIN = "http://localhost";

export function request(method: string, path: string, body?: BodyInit | object) {
  const isForm = body instanceof FormData;
  return new Request(ORIGIN + path, {
    method,
    headers: { host: "localhost", origin: ORIGIN, ...(body && !isForm ? { "content-type": "application/json" } : {}) },
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });
}

export function params<T extends Record<string, string>>(p: T) {
  return { params: Promise.resolve(p) };
}

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x04, 0x47, 0x50, 0xff, 0xda, 0x00, 0x02, 0x00]);

export function albumForm(groupId: string, audience: { kind: "group" } | { kind: "people"; to: string[] }, note = "ないしょの一言") {
  const form = new FormData();
  form.set("meta", JSON.stringify({ title: "夏の思い出", tone: 1, opening: "", closing: "", items: [{ kind: "photo", id: "ph-1", orientation: "portrait", note }] }));
  form.set("photo:ph-1", new File([JPEG], "a.jpg", { type: "image/jpeg" }));
  form.set("group", groupId);
  form.set("audience", audience.kind);
  if (audience.kind === "people") form.set("to", JSON.stringify(audience.to));
  return form;
}

export async function withLength(req: Request) {
  const buf = await req.arrayBuffer();
  return new Request(req.url, { method: req.method, headers: { ...Object.fromEntries(req.headers), "content-length": String(buf.byteLength) }, body: buf });
}

export async function photoKeys(albumId: string) {
  return (await state.env!.PHOTOS.list({ prefix: photoPrefix(albumId) })).objects.map((o) => o.key);
}
