import { NextResponse } from "next/server";
import { reverseGeocode } from "@/lib/geocode";
import { ADZUNA_COUNTRIES } from "@/lib/jobs";
import { searchAllSources } from "@/lib/sources";
import { miles } from "@/lib/geo";
import { fetchLocalBusinesses, radiusMilesForAnswers } from "@/lib/localBusinesses";
import { SCAN_FREE, SCAN_PRO, sanitizeElements, type OverpassElement } from "@/lib/overpass";
import { allowedRequest } from "@/lib/accountPlan";
import { brain } from "@/lib/brain";
import { rankWithLearning } from "@/lib/learning";
import { protectRows } from "@/lib/lockedResults";
import { FREE } from "@/lib/plan";
import { getDriveTimes } from "@/lib/routing";
import { deadLinks } from "@/lib/linkCheck";
import { Deadline, KEEPALIVE_MS, SEARCH_BUDGET_MS } from "@/lib/deadline";
import { highSchoolProof, openTo, postgradOnly, returningOnly } from "@/lib/eligibility";
import { scoreLive } from "@/lib/scoring";
import type { Answers, DriveTime, Learned, LocationAnswer, RawListing, RoleKey, ScoredListing } from "@/lib/types";

const PRELIM_RADIUS_MILES = 300;
const PRELIM_CAP = 50;
// Companies in the student's field, then local businesses for a small project. Nest Pro gets ten
// times as many. The two free numbers together stay under the 100 places one routing call takes.
const CAPS = { company: 60, project: 30 };
const PRO_TIMES = 10;

const isContactable = (r: RawListing) => Boolean(r.websiteUrl || r.phone || r.contactEmail);

export async function POST(req: Request) {
  // One clock for the whole request. The host cuts the response off at about 30s (see
  // lib/deadline.ts), and a cut-off response is not this route's own JSON, which the results
  // screen words properly. Every network call below takes its timeout from this budget, so the
  // route always answers for itself, with whatever it managed to find, before then.
  const deadline = new Deadline(SEARCH_BUDGET_MS);
  const body = await req.json();
  const { answers, loc, osm, pro, cold, read } = body as { read?: boolean; answers: Answers; loc: LocationAnswer; osm?: unknown; pro?: boolean; cold?: boolean };

  if (!loc || typeof loc.lat !== "number" || typeof loc.lng !== "number") {
    return NextResponse.json({ error: "Missing location" }, { status: 400 });
  }

  // High-school searches: the business records the student's browser fetched from Overpass
  // (see lib/overpass.ts). Untrusted, so sanitized; absent when the browser's query failed.
  if (!(await allowedRequest(req, "search", body.usageId, pro === true))) {
    return NextResponse.json({ error: "allowance" }, { status: 403 });
  }
  const elements = sanitizeElements(osm);
  const prior = cold && Number.isInteger(body.postedCount) ? Math.max(0, Math.min(FREE.results, body.postedCount)) : 0;
  return streamWithKeepAlive(search(answers, loc, deadline, elements, pro === true, cold === true, read === true, prior));
}

// Sends the search result as JSON once it is ready, with a single space before it every
// KEEPALIVE_MS while it runs. JSON allows leading whitespace, so the client's res.json() reads
// the body unchanged. The status is committed as 200 when the first byte goes out, which is
// fine because every outcome below already has a 200 shape the results screen handles. An
// unexpected throw becomes the same "Search failed" shape, not a broken body.
function streamWithKeepAlive(work: Promise<Response>): Response {
  const encoder = new TextEncoder();
  let timer: ReturnType<typeof setInterval> | undefined;
  let done = false;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (text: string) => {
        if (!done) controller.enqueue(encoder.encode(text));
      };
      send(" ");
      timer = setInterval(() => send(" "), KEEPALIVE_MS);
      work
        .then((res) => res.text())
        .catch(() => JSON.stringify({ results: [], coverage: true, error: "Search failed" }))
        .then((json) => {
          clearInterval(timer);
          send(json);
          if (!done) controller.close();
          done = true;
        });
    },
    // The browser went away. Stop the keepalive; the search finishes and its result is dropped.
    cancel() {
      done = true;
      clearInterval(timer);
    },
  });

  return new Response(stream, {
    status: 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

async function search(answers: Answers, loc: LocationAnswer, deadline: Deadline, elements: OverpassElement[] = [], pro = false, cold = false, read = false, prior = 0): Promise<Response> {
  // Reverse-geocode server-side so we always search with a real place name
  // "your current location" (the label from the browser geolocation path) would
  // otherwise be sent straight to the jobs API as junk search text.
  let countryCode = "";
  let cityLabel = loc.label;
  const known = typeof loc.countryCode === "string" && /^[a-z]{2}$/.test(loc.countryCode) && typeof loc.town === "string" && loc.town.length < 90;
  if (known) {
    countryCode = loc.countryCode!;
    cityLabel = loc.town!;
  } else try {
    const rev = await reverseGeocode(loc.lat, loc.lng, deadline);
    countryCode = rev.countryCode;
    cityLabel = rev.label;
  } catch {
    return NextResponse.json({ results: [], coverage: false });
  }

  // The browser asks twice, side by side: once for posted internships, and once (`cold`) for
  // companies and local businesses to write to. Neither waits for the other or can fail it.
  // A business here is a place to email, never a confirmed opening.
  if (cold) {
    const radiusMiles = radiusMilesForAnswers(answers.max);
    const roles: RoleKey[] = (answers.role || []).filter((r): r is RoleKey => r !== "other");

    let raw: RawListing[] = [];
    try {
      raw = await fetchLocalBusinesses({ lat: loc.lat, lng: loc.lng, radiusMiles, roles, cityLabel, roleOther: answers.roleOther, deadline, elements, scanLimit: pro ? SCAN_PRO : SCAN_FREE });
    } catch {
      return NextResponse.json({ results: [], coverage: true, coldOutreach: true, error: "Search failed" });
    }

    // A business is only worth pitching if the student can reach it. An OpenStreetMap entry with
    // no website, phone, email, or street address gives them nothing to act on; in Campbell the
    // top result was one of these ("Civil Engineering Associates", a name and a pin, nothing that
    // could be checked or contacted), so they are left out.
    raw = raw.filter((r) => isContactable(r) || r.addressIsStreet);

    if (raw.length === 0) {
      return NextResponse.json({ results: [], coverage: true, coldOutreach: true, hsRadiusMiles: radiusMiles, hsCity: cityLabel });
    }

    // Five branches of one coffee chain are one answer, not five: only the nearest is kept.
    const chains = new Set<string>();
    const room = { company: CAPS.company * (pro ? PRO_TIMES : 1), project: CAPS.project * (pro ? PRO_TIMES : 1) };
    const nearest = raw
      .map((r) => ({ r, dist: miles(loc.lat, loc.lng, r.lat!, r.lng!) }))
      .sort((a, b) => a.dist - b.dist)
      .filter(({ r }) => {
        if (!r.chain) return true;
        const name = r.company.toLowerCase();
        return !chains.has(name) && Boolean(chains.add(name));
      })
      .map((x) => x.r)
      .filter((r) => room[r.kind === "company" ? "company" : "project"]-- > 0);

    // The nearest ones get real drive times and a website check. The rest of a wide search use an
    // estimated distance, because the free routing service takes about 100 places at a time.
    const first = (kind: string, n: number) => nearest.filter((r) => r.kind === kind).slice(0, n);
    const near = [...first("company", CAPS.company), ...first("project", CAPS.project)];
    const capped = [...near, ...nearest.filter((r) => !near.includes(r))];

    // Drive times and the website check run side by side, each within the request's budget.
    const [driveResult, dead] = await Promise.all([
      getDriveTimes(
        { lat: loc.lat, lng: loc.lng },
        near.map((l) => ({ lat: l.lat!, lng: l.lng! })),
        deadline,
      ).catch(() => undefined), // scoreLive falls back to a straight-line estimate per listing
      deadLinks(near.flatMap((l) => (l.websiteUrl ? [l.websiteUrl] : [])), deadline),
    ]);
    // Road miles and straight-line miles cannot share a list: the straight ones look closer than
    // they are and jump the queue. Places without a route get their straight line stretched by
    // how much longer real roads turned out to be around here (1.3 if nothing was routed).
    const straight = capped.map((r) => miles(loc.lat, loc.lng, r.lat!, r.lng!));
    const ratios = (driveResult ?? []).flatMap((t, i) => (t.miles && straight[i] > 0.2 ? [t.miles / straight[i]] : [])).sort((a, b) => a - b);
    const stretch = Math.min(2, Math.max(1, ratios[Math.floor(ratios.length / 2)] ?? 1.3));
    const driveTimes: DriveTime[] = capped.map((_, i) => ({ minutes: driveResult?.[i]?.minutes ?? null, miles: driveResult?.[i]?.miles ?? straight[i] * stretch }));
    for (const l of near) if (l.websiteUrl && dead.has(l.websiteUrl)) l.websiteUrl = null;

    // Businesses with a website, phone, or email come first, in score order; the ones a student
    // could only visit in person follow. A listed website or phone is also what lets a student
    // check the business is still there before writing to it.
    const scored = scoreLive(answers, { lat: loc.lat, lng: loc.lng }, capped, driveTimes);
    // Rank once before limiting the list. Writing a pitch can't move another business
    // across the free boundary. Reply totals take no AI inference.
    const biz = scored.map(r => r.id).slice(0, 700);
    const timeout = Math.min(2500, deadline.remaining() - 1000);
    const learned = biz.length && timeout > 0
      ? await brain<Learned>("/learned", { biz }, timeout).catch(() => null)
      : null;
    const coldRows = rankWithLearning(scored, learned);
    const ranked = [...coldRows.filter(c => c.kind === "company"), ...coldRows.filter(c => c.kind === "project")];
    return NextResponse.json({
      results: pro ? ranked : await protectRows(ranked, prior),
      coverage: true,
      coldOutreach: true,
      hsRadiusMiles: radiusMiles,
      hsCity: cityLabel,
    });
  }

  let raw: RawListing[] = [];
  try {
    raw = await searchAllSources({
      countryCode,
      cityLabel,
      lat: loc.lat,
      lng: loc.lng,
      // Deliberately the same radius the prelim filter below uses, not the student's stated
      // maximum. Distance is scored, not gated, so cutting the employer boards tighter than
      // every other source would hide listings purely for coming from a board.
      maxMiles: PRELIM_RADIUS_MILES,
      wantsRemote: answers.mode === "remote" || answers.how === "none",
      roles: (answers.role || []).filter((r): r is RoleKey => r !== "other"),
      roleOther: (answers.role || []).includes("other") ? answers.roleOther : undefined,
      withinMiles: radiusMilesForAnswers(answers.max),
      readFull: read,
      hs: answers.stage === "hs",
      deadline,
    });
  } catch {
    return NextResponse.json({ results: [], coverage: true, error: "Search failed" });
  }

  if (raw.length === 0) {
    // Nothing found, and outside Adzuna's countries that is a coverage gap rather than a
    // genuinely empty search, which the results screen words differently.
    return NextResponse.json({ results: [], coverage: ADZUNA_COUNTRIES.has(countryCode) });
  }

  // Read who each one is for, and drop what no undergraduate or younger student can take.
  const student = answers.stage === "hs" || answers.stage === "ug";
  raw = raw.filter((r) => !returningOnly(r.title) && (!student || !postgradOnly(r.title, r.description))).map((r) => ({ ...r, kind: "posted" as const, openTo: openTo(r.title, r.description, r.fullText || (r.source !== "Adzuna" && r.description.length > 800)) }));

  // A high schooler only sees postings that say high schoolers can apply. One that says nothing
  // is left out, the same as one that says no (owner's rule). `unread` is how many still have to
  // be read in full before that is known.
  const hs = answers.stage === "hs";
  const unread = hs ? raw.filter((r) => r.source === "Adzuna" && !r.fullText && r.openTo !== "college").length : 0;
  if (hs) raw = raw.flatMap((r) => (r.openTo === "hs" ? { ...r, openQuote: highSchoolProof(r.title, r.description) ?? undefined } : []));
  if (raw.length === 0) return NextResponse.json({ town: cityLabel, countryCode, results: [], unread, coverage: true });

  const byDistance = raw
    .map((r) => ({ r, dist: r.lat !== null && r.lng !== null ? miles(loc.lat, loc.lng, r.lat, r.lng) : null }))
    .filter((x) => x.dist === null || x.dist <= PRELIM_RADIUS_MILES)
    .sort((a, b) => (a.dist ?? 1e9) - (b.dist ?? 1e9));

  // Taking the nearest 50 outright lets one provider own the whole shortlist. In a city where
  // Adzuna alone returns fifty listings inside a mile, every employer-board result sorts below
  // the cut and the student never sees it, even though a posting read off the company's own
  // board is the better link to apply through. Measured before this: San Francisco and Austin
  // came back 50/50 Adzuna while the boards held internships in both.
  //
  // So each provider is guaranteed a small share first, and only then is the rest filled by
  // distance. This picks candidates; scoreLive still ranks what survives, so a reserved slot
  // buys a listing consideration, not a place at the top.
  const RESERVED_PER_SOURCE = 8;
  const chosen = new Set<(typeof byDistance)[number]>();
  const perSource = new Map<string, number>();

  for (const x of byDistance) {
    const src = x.r.source ?? "Other";
    const used = perSource.get(src) ?? 0;
    if (used >= RESERVED_PER_SOURCE || chosen.size >= PRELIM_CAP) continue;
    perSource.set(src, used + 1);
    chosen.add(x);
  }
  for (const x of byDistance) {
    if (chosen.size >= PRELIM_CAP) break;
    chosen.add(x);
  }

  const prelim = byDistance.filter((x) => chosen.has(x));
  const listings = prelim.map((x) => x.r);

  let driveTimes: (DriveTime | null)[] | undefined;
  try {
    driveTimes = await getDriveTimes(
      { lat: loc.lat, lng: loc.lng },
      listings.map((l) => (l.lat === null || l.lng === null ? null : { lat: l.lat, lng: l.lng })),
      deadline,
    );
  } catch {
    // scoreLive falls back to a straight-line estimate per listing
  }

  const ranked = shortlist(scoreLive(answers, { lat: loc.lat, lng: loc.lng }, listings, driveTimes), answers)
    .map(c => ({ ...c, base: c.s, yesHere: 0, tagNote: "" }));
  return NextResponse.json({ town: cityLabel, countryCode, results: pro ? ranked : await protectRows(ranked, 0), unread, coverage: true });
}

// Keeps a posting only if it is the work the student picked and somewhere they could get to.
// Eight on-target internships beat fifty that are mostly something else.
function shortlist(list: ScoredListing[], a: Answers): ScoredListing[] {
  const remoteOk = a.mode !== "onsite";
  const reach = radiusMilesForAnswers(a.max) * 1.5;
  const canReach = (c: ScoredListing) => (c.d === null ? remoteOk && c.remoteGuess !== "onsite" : a.mode !== "remote" && a.how !== "none" && c.d <= reach);
  const inField = (c: ScoredListing) => c.parts["Role fit"] >= 0.8;
  const best = list.filter((c) => inField(c) && canReach(c));
  // Thin area: say what is nearest in the field, with its real distance, over showing nothing.
  const farther = best.length >= 5 ? [] : list.filter((c) => inField(c) && !canReach(c) && (c.d === null ? false : a.mode !== "remote" && a.how !== "none" && c.d <= 60)).slice(0, 5 - best.length);
  const kept = [...best, ...farther];
  return mixEmployers(kept);
}

// One company with nine openings should not be the whole first screen: its first two keep their
// place and the rest follow everyone else.
function mixEmployers(list: ScoredListing[]): ScoredListing[] {
  const count = new Map<string, number>();
  const later: ScoredListing[] = [];
  const first = list.filter((c) => {
    const who = c.company.toLowerCase().replace(/\b(inc|llc|corp|corporation|co|ltd)\b|[^a-z0-9]/g, "");
    const n = (count.get(who) ?? 0) + 1;
    count.set(who, n);
    if (n > 2) later.push(c);
    return n <= 2;
  });
  return [...first, ...later];
}
