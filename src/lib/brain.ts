import crypto from "crypto";
import { clientIp, visitorFromRequest } from "./visitorId";

// The site's side of workers/nest-brain, a small Cloudflare Worker that runs the AI model, keeps
// the pitch cache and counts reported replies. It lives on Cloudflare's free tier and stops
// itself before the free daily allowance runs out, so nothing here can produce a bill.
//
// The shared token is derived one-way from a secret the server already has, so there is no extra
// environment variable to set. The Worker stores only a hash of it.
const BRAIN_URL = process.env.BRAIN_URL ?? "https://nest-brain.obattisha.workers.dev";
const token = () => crypto.createHmac("sha256", process.env.SUPABASE_SECRET_KEY ?? "").update("nest-brain-v1").digest("hex");

export class BrainError extends Error {}

export async function brain<T>(path: string, body: unknown, timeoutMs = 20_000): Promise<T> {
  const res = await fetch(BRAIN_URL + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}` },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = (await res.json().catch(() => ({ error: "failed" }))) as T & { error?: string; detail?: string };
  if (!res.ok || data.error) {
    if (data.error !== "daily_limit" && data.error !== "your_limit") console.error("[brain]", path, res.status, data.error, data.detail);
    throw new BrainError(data.error ?? "failed");
  }
  return data;
}

type Message = { role: "system" | "user" | "assistant"; content: string };

export async function askAi<T>(opts: { task: "pitch" | "followup" | "interview"; who: string; messages: Message[]; schema: object; maxTokens?: number }): Promise<T> {
  // The model now and then returns broken JSON, so one more try before giving up. The two
  // timeouts together stay under the host's limit of about 30s.
  for (let attempt = 0; ; attempt++) {
    const { text } = await brain<{ text: string }>("/ai", opts, attempt ? 8_000 : 13_000);
    try {
      return JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as T;
    } catch {
      if (attempt) throw new BrainError("failed");
    }
  }
}

// Who to count an AI call against: a hash of address and browser that changes every day.
export function dailyCaller(h: Headers): string {
  return visitorFromRequest(clientIp(h), h.get("user-agent") ?? "", new Date().toISOString().slice(0, 10));
}

// Reply reports are kept under a hash of the browser's random reporter id, never the id itself.
export function reporterHash(id: string): string {
  return crypto.createHmac("sha256", process.env.AUTH_SECRET ?? "").update(`reporter|${id}`).digest("hex").slice(0, 32);
}

// These routes are only for the site's own pages.
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return Boolean(origin && host && new URL(origin).host === host);
  } catch {
    return false;
  }
}

export const clip = (v: unknown, max: number): string => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
// The owner's copy rule for anything the site shows, applied to AI text too.
export const tidy = (s: unknown, max = 600): string => clip(s, max).replace(/\s*[\u2014\u2013]\s*/g, ", ");

export function brainErrorResponse(err: unknown): Response {
  const code = err instanceof BrainError ? err.message : "failed";
  const known = code === "daily_limit" || code === "your_limit";
  return Response.json({ error: known ? code : "failed" }, { status: known ? 429 : 502 });
}
