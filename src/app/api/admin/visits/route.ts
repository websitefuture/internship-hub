import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { EVENT_PREFIX } from "@/lib/activity";
import { auth } from "@/auth";
import { ownVisitorIds, VISITOR_RE } from "@/lib/visitorId";

// Visit cleanup for /admin/stats. Only signed-in admins (ADMIN_EMAILS) may call it.
//   { action: "remove-mine", device }     -> delete every view this browser made (sent automatically
//                                            whenever the owner opens the stats page)
//   { action: "remove", visitor }         -> delete every view by one visitor picked from the list

const ADMINS = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

// The tracker went live in October 2026; no row is older than this.
const FIRST_DAY = "2026-10-01";

export async function POST(req: Request) {
  const session = await auth();
  const email = session?.user?.email?.toLowerCase();
  if (!email || !ADMINS.includes(email)) return NextResponse.json({ error: "Not allowed" }, { status: 403 });

  let body: { action?: unknown; device?: unknown; visitor?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const device = typeof body.device === "string" ? body.device : null;
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);

  let ids: string[];
  if (body.action === "remove-mine") {
    ids = ownVisitorIds(req.headers, device, FIRST_DAY);
  } else if (body.action === "remove" && typeof body.visitor === "string" && VISITOR_RE.test(body.visitor)) {
    ids = [body.visitor];
  } else {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!ids.length) return NextResponse.json({ removed: 0 });
  const [views, events] = await Promise.all([
    db.from("page_views").delete({ count: "exact" }).in("visitor", ids),
    db.from("user_data").delete({ count: "exact" }).like("user_email", EVENT_PREFIX + "%").in("results->>visitor", ids),
  ]);
  if (views.error || events.error) return NextResponse.json({ error: "Cleanup failed" }, { status: 500 });
  return NextResponse.json({ removed: (views.count ?? 0) + (events.count ?? 0), ids });
}
