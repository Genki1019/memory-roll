import { getCloudflareContext } from "@opennextjs/cloudflare";
import { betterAuth } from "better-auth";
import { magicLink } from "better-auth/plugins";
import { headers } from "next/headers";
import { DAY_MS } from "../days";
import { NAME_LIMIT } from "../limits";
import { cleanText } from "./text";

const DAY = DAY_MS / 1000;

export type User = { id: string; displayName: string; email: string };

export function db() {
  return getCloudflareContext().env.DB;
}

type Setting = "BETTER_AUTH_SECRET" | "BETTER_AUTH_URL" | "RESEND_API_KEY" | "MAIL_FROM" | "ADMIN_EMAILS";

export function setting(env: CloudflareEnv, key: Setting): string | undefined {
  return (env as unknown as Record<Setting, string | undefined>)[key] || process.env[key] || undefined;
}

const LINK_TABLE = { join: "invites", gift: "addressees" } as const;

async function canReceiveLink(env: CloudflareEnv, email: string, url: string) {
  const known = await env.DB.prepare('SELECT 1 FROM "user" WHERE email = ?').bind(email.toLowerCase()).first();
  if (known) return true;
  const callback = new URL(url).searchParams.get("callbackURL") ?? "";
  const [, kind, token] = /^\/(join|gift)\/([\w-]{20,})$/.exec(new URL(callback, url).pathname) ?? [];
  if (!token) return false;
  const link = await env.DB.prepare(`SELECT 1 FROM ${LINK_TABLE[kind as keyof typeof LINK_TABLE]} t JOIN groups g ON g.id = t.group_id WHERE t.token_hash = ? AND t.expires_at > ? AND g.deleted_at IS NULL`)
    .bind(await hashToken(token), new Date().toISOString())
    .first();
  return link !== null;
}

async function sendMail(env: CloudflareEnv, to: string, url: string) {
  const apiKey = setting(env, "RESEND_API_KEY");
  if (!apiKey) {
    console.log(`[magic link] ${to}: ${url}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: setting(env, "MAIL_FROM"),
      to,
      subject: "memory roll にログイン",
      text: `下のリンクを押すと memory roll が開きます。\n\n${url}\n\nリンクの有効期限は15分です。心当たりがない場合は、このメールを無視してください。`,
    }),
  });
  if (!res.ok) throw new Error(`mail failed: ${res.status} ${await res.text().catch(() => "")}`);
}

const instances = new WeakMap<D1Database, ReturnType<typeof createAuth>>();

function createAuth(env: CloudflareEnv) {
  return betterAuth({
    database: env.DB,
    secret: setting(env, "BETTER_AUTH_SECRET"),
    baseURL: setting(env, "BETTER_AUTH_URL"),
    session: { expiresIn: 180 * DAY, updateAge: DAY },
    databaseHooks: {
      user: {
        create: { before: async (user) => ({ data: { ...user, name: cleanText(user.name, NAME_LIMIT) ?? "なまえなし" } }) },
        update: { before: async (user) => ({ data: user.name === undefined ? user : { ...user, name: cleanText(user.name, NAME_LIMIT) ?? "なまえなし" } }) },
      },
    },
    plugins: [
      magicLink({
        expiresIn: 15 * 60,
        storeToken: "hashed",
        sendMagicLink: async ({ email, url }) => {
          if (await canReceiveLink(env, email, url)) await sendMail(env, email, url);
        },
      }),
    ],
  });
}

export function auth() {
  const env = getCloudflareContext().env;
  let instance = instances.get(env.DB);
  if (!instance) {
    instance = createAuth(env);
    instances.set(env.DB, instance);
  }
  return instance;
}

export async function currentUser(): Promise<User | null> {
  const requestHeaders = await headers();
  const session = await auth().api.getSession({ headers: requestHeaders });
  return session ? { id: session.user.id, displayName: session.user.name, email: session.user.email } : null;
}

export async function hashToken(token: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function daysFromNow(days: number) {
  return new Date(Date.now() + days * DAY * 1000).toISOString();
}

