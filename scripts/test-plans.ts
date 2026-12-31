import assert from "node:assert/strict";
import test from "node:test";
import { changePlan, currentPlan, remaining, resetDate, validAction, type Allowance } from "../src/lib/plan";
import { planKey, readAccountPlan, updateAccountPlan } from "../src/lib/accountPlan";
import { isFull, isPreview, visibleRows } from "../src/lib/shortlist";
import { openRow, protectRows } from "../src/lib/lockedResults";
import { activityCounts, totals, type View } from "../src/lib/statsCalc";
import { isActivity, type Activity } from "../src/lib/activity";
import { rankWithLearning, type Ranked } from "../src/lib/learning";
import { SCAN_FREE, SCAN_PRO, buildQuery } from "../src/lib/overpass";
import { openGmailDraft, trackActivity } from "../src/components/ViewTracker";

const at = Date.UTC(2026, 11, 30);
const reserve = (kind: Allowance) => ({ id: crypto.randomUUID(), kind, action: "reserve" as const });

for (const [kind, cap] of [["search", 3], ["pitch", 2]] as const) {
  test(`${kind} charges once per success, refunds failure and resets at UTC month boundary`, () => {
    let plan = currentPlan(null, at);
    const failed = reserve(kind);
    const pending = changePlan(plan, failed, at).plan;
    assert.equal(remaining(pending, kind), cap - 1);
    assert.equal(remaining(changePlan(pending, { ...failed, action: "release" }, at).plan, kind), cap);
    assert.equal(remaining(currentPlan(pending, at + 6 * 60_000), kind), cap);
    for (let i = 0; i < cap; i++) {
      const op = reserve(kind);
      assert.ok(validAction(op));
      plan = changePlan(plan, op, at).plan;
      plan = changePlan(plan, op, at).plan;
      for (const action of ["finish", "finish", "release"] as const) plan = changePlan(plan, { ...op, action }, at).plan;
      assert.equal(remaining(plan, kind), cap - i - 1);
    }
    assert.equal(changePlan(plan, reserve(kind), at).allowed, false);
    assert.equal(changePlan(plan, reserve(kind === "search" ? "pitch" : "search"), at).allowed, true);
    assert.equal(resetDate(plan.month), "January 1");
    assert.equal(remaining(currentPlan(plan, Date.UTC(2027, 0, 1)), kind), cap);
    const unlocked = changePlan(plan, { action: "pro", on: true }, at).plan;
    assert.equal(changePlan(unlocked, reserve(kind), at).allowed, true);
    assert.equal(currentPlan(unlocked, Date.UTC(2027, 0, 1)).pro, true);
    assert.equal(remaining(changePlan(unlocked, { action: "pro", on: false }, at).plan, kind), 0);
    assert.equal(validAction({ ...failed, id: "invalid" }), false);
  });
}

test("concurrent devices share three searches per account without overwriting each other", async () => {
  // Simulate the Supabase REST interface in memory. No network and no user data.
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://db.invalid";
  process.env.SUPABASE_SECRET_KEY = "test-only";
  const records = new Map<string, { results: { revision: string }; user_email: string }>();
  const original = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    assert.equal(url.host, "db.invalid");
    assert.equal(url.pathname, "/rest/v1/user_data");
    const row = init?.body ? JSON.parse(String(init.body)) : null;
    const key = url.searchParams.get("user_email")?.slice(3) ?? row.user_email;
    const old = records.get(key);
    if (init?.method === "POST" && old) return Response.json({ code: "23505" }, { status: 409 });
    if (init?.method === "PATCH" && url.searchParams.get("results->>revision") !== "eq." + old?.results.revision) return Response.json([]);
    if (row) records.set(key, row);
    const record = records.get(key);
    return Response.json(record ? [record] : []);
  };
  try {
    const user = "one@example.invalid";
    const calls = Array.from({ length: 4 }, () => reserve("search"));
    const results = await Promise.all(calls.map(op => updateAccountPlan(user, op)));
    assert.equal(results.filter(r => r.allowed).length, 3);
    assert.equal(records.size, 1);
    assert.ok(records.has(planKey(user)));
    const other = "two@example.invalid";
    assert.equal((await updateAccountPlan(other, reserve("search"))).allowed, true);
    assert.equal((await readAccountPlan(user.toUpperCase()))?.uses.length, 3);
    assert.equal((await readAccountPlan(other))?.uses.length, 1);
    await updateAccountPlan(user, { action: "pro", on: true });
    assert.equal((await readAccountPlan(user))?.pro, true);
    assert.equal((await readAccountPlan(other))?.pro, false);
  } finally {
    globalThis.fetch = original;
  }
});

const listing = (kind: Ranked["kind"], id: string) => ({
  id, kind, title: "Design internship", company: "Studio " + id, category: "Design",
  addressIsStreet: true, locationLabel: "1 Example St", url: "https://example.invalid/apply",
  phone: "555-5555", contactEmail: "studio@example.invalid", s: 78, d: 2, openTo: "hs",
  coldOutreach: kind !== "posted",
} as Ranked);

test("one ranked free window spans groups and excludes all locked details", async () => {
  process.env.AUTH_SECRET = crypto.randomUUID();
  const posted = [listing("posted", "1"), listing("posted", "2")];
  const cold = [listing("company", "3"), listing("company", "4"), listing("project", "5"), listing("project", "6")];
  const mixed = [...cold, ...posted];
  const rows = visibleRows(mixed, false, false, false);
  assert.deepEqual(rows.filter(isFull).map(r => r.id), ["1", "2", "3", "4", "5"]);
  assert.deepEqual(visibleRows(mixed, true, false, true).map(r => r.id), ["1", "2", "3", "4"]);
  assert.equal(visibleRows(mixed, true, false, false).filter(isFull).length, 6);
  assert.equal(visibleRows([{ ...posted[0], openTo: "unknown" }, ...mixed], true, true, false).length, 6);
  const protectedRows = await protectRows(cold, posted.length);
  assert.equal(protectedRows.filter(isFull).length, 3);
  const last = protectedRows[3];
  assert.ok(isPreview(last) && last.sealed);
  assert.equal(last.company, "Studio 6");
  assert.equal(last.category, "Design");
  for (const key of ["s", "d", "websiteUrl", "url", "phone", "contactEmail", "locationLabel", "parts", "description"]) {
    assert.equal(key in last, false);
  }
  assert.deepEqual(await openRow(last.sealed), cold[3]);
  const postedPreview = (await protectRows(posted, 5))[0];
  assert.ok(isPreview(postedPreview));
  assert.equal(postedPreview.title, posted[0].title);
  assert.equal("url" in postedPreview, false);
});

test("reply ranking happens before limiting and scans keep their respective sizes", () => {
  const cold = Array.from({ length: 8 }, (_, i) => listing("company", String(i)));
  const ranked = rankWithLearning(cold, { biz: { "7": { yes: 1, total: 1 } }, tags: {} });
  assert.equal(visibleRows(ranked, false, true, false)[0].id, "7");
  assert.equal(SCAN_FREE, 200);
  assert.equal(SCAN_PRO, 2000);
  for (const n of [SCAN_FREE, SCAN_PRO]) assert.ok(buildQuery(0, 0, 5, [["[shop]"]], 12000, n).includes(`out center ${n};`));
});

test("dashboard counts actions by selected dates without adding visits", () => {
  const row = (event: Activity, at = "2026-12-30T22:00:00Z") => ({ event, at, visitor: "a" });
  const views = [{ path: "/", at: "2026-12-30T22:00:00Z", visitor: "a" }] as View[];
  const counts = activityCounts([
    row("search_finished"), row("search_finished"), row("unlock_clicked"),
    row("pitch_made"), row("gmail_opened"), row("unlock_clicked", "2026-12-31T12:00:00Z"),
  ], "2026-12-30", "2026-12-30");
  assert.deepEqual(counts.map(c => c.count), [2, 1, 1, 1]);
  assert.deepEqual(totals(views, [], "2026-12-30", "2026-12-30"), { views: 1, visitors: 1 });
  assert.equal(isActivity("unknown"), false);
});

test("owner devices and blocked Gmail windows generate zero events", async () => {
  let excluded = true;
  const messages: Blob[] = [];
  const nav = { sendBeacon: (_: string, body: Blob) => { messages.push(body); return true; } };
  Object.defineProperty(globalThis, "navigator", { value: nav, configurable: true });
  const stub = { open: (): object | null => null };
  Object.assign(globalThis, { window: stub, localStorage: { getItem: () => excluded ? "1" : null, setItem: () => {} } });
  trackActivity("unlock_clicked");
  excluded = false;
  assert.equal(openGmailDraft("https://example.invalid/"), false);
  assert.equal(messages.length, 0);
  let navigated = false;
  stub.open = () => ({ location: { replace() { navigated = true; } } });
  assert.equal(openGmailDraft("https://example.invalid/"), true);
  assert.ok(navigated);
  assert.equal(messages.length, 1);
  const data = JSON.parse(await messages[0].text());
  assert.deepEqual(Object.keys(data).sort(), ["device", "event", "id"]);
  assert.equal(data.event, "gmail_opened");
});
