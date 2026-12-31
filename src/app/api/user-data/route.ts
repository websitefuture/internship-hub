import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { planKey, readAccountPlan } from "@/lib/accountPlan";
import { auth } from "@/auth";

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);

// The student's tracker (drafts, replies, follow-ups) sits in its own row beside their answers, so
// the answers autosave and the tracker autosave can never overwrite each other.
const trackerKey = (email: string) => `tracker:${email}`;

export async function GET() {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const [{ data, error }, tracker, plan] = await Promise.all([
    supabase.from("user_data").select("answers, results").eq("user_email", email).maybeSingle(),
    supabase.from("user_data").select("results").eq("user_email", trackerKey(email)).maybeSingle(),
    readAccountPlan(email).catch(() => null),
  ]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ plan, answers: data?.answers ?? null, results: data?.results ?? null, tracker: tracker.data?.results ?? null });
}

// Right-to-delete, exposed in the app as "Delete my saved data" and promised in the privacy
// policy. It removes the row outright rather than flagging it, so nothing survives the call.
export async function DELETE() {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { error } = await supabase.from("user_data").delete().in("user_email", [email, trackerKey(email), planKey(email)]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}

export async function POST(req: Request) {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const body = await req.json();
  if ("tracker" in body) {
    if (JSON.stringify(body.tracker ?? null).length > 1_000_000) return NextResponse.json({ error: "Too large" }, { status: 413 });
    const { error } = await supabase
      .from("user_data")
      .upsert({ user_email: trackerKey(email), name: "", results: body.tracker ?? null, updated_at: new Date().toISOString() }, { onConflict: "user_email" });
    return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ ok: true });
  }
  // Only overwrite what this request actually carries. Answers are now saved as they are
  // given, mid-questionnaire, and a full-row upsert would null the saved shortlist every
  // time one of those went through.
  // The account's name is not stored: nothing ever read it back, and most students using this
  // are minors, so the row keeps only the email that identifies it.
  const row: Record<string, unknown> = {
    user_email: email,
    name: "",
    updated_at: new Date().toISOString(),
  };
  if ("answers" in body) row.answers = body.answers ?? null;
  if ("results" in body) row.results = body.results ?? null;

  const { error } = await supabase.from("user_data").upsert(row, { onConflict: "user_email" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
