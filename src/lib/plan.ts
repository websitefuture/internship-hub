export const FREE = { search: 3, pitch: 2, results: 5 } as const;
export type Allowance = "search" | "pitch";
export type Use = { kind: Allowance; id: string; at: number; done: boolean };
export type Plan = { month: string; pro: boolean; uses: Use[] };
export type PlanAction =
  | { action: "pro"; on: boolean }
  | { action: "reserve" | "finish" | "release"; kind: Allowance; id: string };

// An interrupted request should hold a slot only briefly, even if the tab disappears.
const HOLD = 5 * 60_000;

export function currentPlan(saved?: Plan | null, now = Date.now()): Plan {
  const month = new Date(now).toISOString().slice(0, 7);
  const uses = saved?.month === month && Array.isArray(saved.uses)
    ? saved.uses.filter(u => u.done || u.at + HOLD > now)
    : [];
  return { month, pro: saved?.pro === true, uses };
}

export function resetDate(month: string) {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m, 1)).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
}

export function remaining(plan: Plan, kind: Allowance) {
  return Math.max(0, FREE[kind] - plan.uses.filter(u => u.kind === kind).length);
}

export function changePlan(saved: Plan | null, op: PlanAction, now = Date.now()) {
  const plan = currentPlan(saved, now);
  if (op.action === "pro") {
    plan.pro = op.on;
    return { plan, allowed: true };
  }
  const matches = (u: Use) => u.id === op.id && u.kind === op.kind;
  const existing = plan.uses.find(matches);
  if (op.action === "reserve") {
    if (plan.pro) return { plan, allowed: true };
    if (existing) return { plan, allowed: !existing.done };
    if (!remaining(plan, op.kind)) return { plan, allowed: false };
    plan.uses.push({ id: op.id, kind: op.kind, at: now, done: false });
  } else if (existing && !existing.done) {
    if (op.action === "release") plan.uses = plan.uses.filter(u => !matches(u));
    else plan.uses = plan.uses.map(u => matches(u) ? { ...u, done: true } : u);
  }
  return { plan, allowed: true };
}

export function validAction(op: Partial<PlanAction> | null): op is PlanAction {
  if (!op) return false;
  if (op.action === "pro") return typeof op.on === "boolean";
  return (op.action === "reserve" || op.action === "finish" || op.action === "release")
    && (op.kind === "search" || op.kind === "pitch") && typeof op.id === "string" && /^[a-f0-9-]{36}$/i.test(op.id);
}
