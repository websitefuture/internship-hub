import { createClient } from "@supabase/supabase-js";
import { changePlan, currentPlan, type Allowance, type Plan, type PlanAction } from "./plan";

// Keep usage separate from both autosaves. A late draft or answer must never refund a search.
export const planKey = (email: string) => `usage:${email.toLowerCase()}`;
const db = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
type Saved = Plan & { revision: string };

export async function readAccountPlan(email: string): Promise<Saved | null> {
  const { data, error } = await db().from("user_data").select("results").eq("user_email", planKey(email)).maybeSingle();
  if (error) throw new Error("Unable to read allowance");
  return data?.results ?? null;
}

export async function updateAccountPlan(email: string, op: PlanAction) {
  const user_email = planKey(email);
  const table = db().from("user_data");
  // Compare-and-swap handles simultaneous requests from different tabs or devices.
  for (let i = 0; i < 5; i++) {
    const saved = await readAccountPlan(email);
    const result = changePlan(saved, op);
    if (!result.allowed || (saved?.pro && op.action === "reserve")) return result;
    if (!saved && (op.action === "release" || op.action === "finish")) return result;
    const row = { user_email, name: "", results: { ...result.plan, revision: crypto.randomUUID() }, updated_at: new Date().toISOString() };
    if (!saved) {
      const { error } = await table.insert(row);
      if (error?.code === "23505") continue;
      if (error) throw new Error("Unable to create allowance");
    } else {
      const { data, error } = await table.update(row).eq("user_email", user_email)
        .eq("results->>revision", saved.revision).select("user_email").maybeSingle();
      if (error) throw new Error("Unable to update allowance");
      if (!data) continue;
    }
    return result;
  }
  throw new Error("Allowance changed, please retry");
}

// Guest allowances live on the device. For an account, check the reservation on the
// actual search/pitch route too. Split searches share a single short-lived ID.
export async function allowedRequest(req: Request, kind: Allowance | "unlock", id: unknown, pro: boolean) {
  if (!req.headers.get("cookie")?.includes("authjs.session-token")) return true;
  const { auth } = await import("@/auth");
  const email = (await auth())?.user?.email;
  if (!email) return true;
  const plan = currentPlan(await readAccountPlan(email));
  if (plan.pro) return true;
  if (pro || kind === "unlock") return false;
  return plan.uses.some(u => u.id === id && u.kind === kind && (!u.done || (kind === "search" && Date.now() - u.at < 10 * 60_000)));
}
