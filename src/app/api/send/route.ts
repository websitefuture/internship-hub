import crypto from "crypto";
import { getToken } from "next-auth/jwt";
import { brain, brainErrorResponse, sameOrigin } from "@/lib/brain";
import { blanksIn } from "@/lib/email";
import { SENDS_PER_DAY } from "@/lib/flags";

// Sends one email the student has just approved, from their own Gmail, to one business.
// The site keeps no copy: the sent message is in the student's own Sent folder.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  const secureCookie = (req.headers.get("cookie") ?? "").includes("__Secure-authjs.session-token");
  const jwt = await getToken({ req, secret: process.env.AUTH_SECRET!, secureCookie });
  const gmail = jwt?.gmail as { token: string; until: number } | undefined;
  if (!jwt?.email || !gmail || gmail.until < Date.now() + 5_000) return Response.json({ error: "connect" }, { status: 401 });

  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const to = typeof b?.to === "string" ? b.to.trim() : "";
  const subject = typeof b?.subject === "string" ? b.subject.replace(/[\r\n]+/g, " ").trim() : "";
  const body = typeof b?.body === "string" ? b.body.trim() : "";
  // One plain address only, so an email can never go to a list.
  if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(to) || to.length > 120) return Response.json({ error: "address" }, { status: 400 });
  if (!subject || subject.length > 200 || body.length < 40 || body.length > 6000 || blanksIn(`${subject}\n${body}`).length) return Response.json({ error: "unfinished" }, { status: 400 });

  try {
    const who = crypto.createHash("sha256").update(`send|${process.env.AUTH_SECRET}|${jwt.email}`).digest("hex").slice(0, 32);
    await brain("/count", { who, task: "send", max: SENDS_PER_DAY }, 8_000);
  } catch (err) {
    return brainErrorResponse(err);
  }

  const mime = [
    `To: ${to}`,
    `Subject: =?UTF-8?B?${Buffer.from(subject).toString("base64")}?=`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(body).toString("base64").replace(/.{76}/g, "$&\r\n"),
  ].join("\r\n");
  const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${gmail.token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ raw: Buffer.from(mime).toString("base64url") }),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  if (res?.ok) return Response.json({ ok: true });
  console.error("[send] Gmail refused:", res?.status, (await res?.text().catch(() => ""))?.slice(0, 300));
  return Response.json({ error: res?.status === 401 ? "connect" : "send_failed" }, { status: res?.status === 401 ? 401 : 502 });
}
