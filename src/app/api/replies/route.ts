import { brain, brainErrorResponse, clip, reporterHash, sameOrigin } from "@/lib/brain";
import { DEVICE_ID_RE } from "@/lib/visitorId";
import type { Learned } from "@/lib/types";

// What businesses answered, as students report it.
// { biz: [...] }                               -> totals per type and for those businesses
// { reporter, report: { biz, tag, result } }   -> records one reply (result null withdraws it)
// { reporter, forget: true }                   -> deletes everything this browser reported
export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b) return Response.json({ error: "bad_request" }, { status: 400 });
  try {
    if (Array.isArray(b.biz)) {
      const ids = b.biz.slice(0, 700).map((x) => clip(x, 60)).filter((x) => x.startsWith("osm-"));
      return Response.json(await brain<Learned>("/learned", { biz: ids }, 8_000));
    }
    if (typeof b.reporter !== "string" || !DEVICE_ID_RE.test(b.reporter)) return Response.json({ error: "bad_request" }, { status: 400 });
    const who = reporterHash(b.reporter);
    if (b.forget === true) {
      await brain("/forget", { who }, 8_000);
      return Response.json({ ok: true });
    }
    const r = (b.report ?? {}) as Record<string, unknown>;
    const biz = clip(r.biz, 60);
    const result = r.result === null ? null : clip(r.result, 5);
    if (!/^osm-(node|way|relation)-\d+$/.test(biz) || (result !== null && !["yes", "no", "none"].includes(result))) return Response.json({ error: "bad_request" }, { status: 400 });
    await brain("/outcome", { biz, who, tag: clip(r.tag, 60) || "other", result }, 8_000);
    return Response.json({ ok: true });
  } catch (err) {
    return brainErrorResponse(err);
  }
}
