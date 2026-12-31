import { allowedRequest } from "@/lib/accountPlan";
import { brainErrorResponse, clip, dailyCaller, sameOrigin } from "@/lib/brain";
import { writePitch } from "@/lib/pitch";

// Reads one business's public website and returns a prediction and a project pitch for it.
// Nothing about the student is accepted here beyond the kinds of work they picked.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const id = clip(b?.id, 60);
  const company = clip(b?.company, 120);
  if (!id || !company) return Response.json({ error: "bad_request" }, { status: 400 });
  const interests = (Array.isArray(b?.interests) ? b.interests : []).slice(0, 10).map((x) => clip(x, 60)).filter(Boolean);
  try {
    if (!(await allowedRequest(req, "pitch", b?.usageId, false))) return Response.json({ error: "allowance" }, { status: 403 });
    const pitch = await writePitch({ id, company, category: clip(b?.category, 60), websiteUrl: clip(b?.websiteUrl, 300), interests, college: b?.college === true, kind: b?.kind === "company" ? "company" : "project", needSite: b?.needSite === true }, dailyCaller(req.headers));
    return Response.json({ pitch });
  } catch (err) {
    return brainErrorResponse(err);
  }
}
