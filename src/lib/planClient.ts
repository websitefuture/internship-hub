import { changePlan, currentPlan, type Plan, type PlanAction } from "./plan";
import { load, save } from "./storage";

const KEY = "usage";
let memory: Plan | null = null;

export function guestPlan() {
  return currentPlan(load<Plan>(KEY) ?? memory);
}

export function clearGuestPlan() {
  memory = null;
  save(KEY, null);
}

export async function applyPlan(signedIn: boolean, op: PlanAction) {
  if (signedIn) {
    const response = await fetch("/api/usage", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(op), keepalive: true,
    });
    if (!response.ok) throw new Error("Unable to save usage");
    return (await response.json()) as { plan: Plan; allowed: boolean };
  }
  const update = () => {
    const result = changePlan(guestPlan(), op);
    memory = result.plan;
    save(KEY, memory);
    return result;
  };
  // Coordinate tabs when both try to take the last free slot.
  return navigator.locks ? navigator.locks.request("nest-usage", update) : update();
}
