import { allowedRequest } from "@/lib/accountPlan";
import { sameOrigin } from "@/lib/brain";
import { openRow } from "@/lib/lockedResults";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json().catch(() => null);
  const keys: unknown = body?.sealed;
  if (body?.pro !== true || !Array.isArray(keys) || !keys.length || keys.length > 150 ||
    !keys.every(k => typeof k === "string" && k.length < 250_000)) {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }
  if (!await allowedRequest(req, "unlock", null, true)) return Response.json({ error: "locked" }, { status: 403 });
  try {
    const rows = await Promise.all(keys.map(openRow));
    return Response.json({ rows }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "invalid_list" }, { status: 400 });
  }
}
