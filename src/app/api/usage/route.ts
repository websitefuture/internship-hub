import { auth } from "@/auth";
import { sameOrigin } from "@/lib/brain";
import { updateAccountPlan } from "@/lib/accountPlan";
import { validAction } from "@/lib/plan";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  const email = (await auth())?.user?.email;
  if (!email) return Response.json({ error: "unauthorized" }, { status: 401 });
  const op = await req.json().catch(() => null);
  if (!validAction(op)) return Response.json({ error: "bad_request" }, { status: 400 });
  try {
    return Response.json(await updateAccountPlan(email, op));
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
