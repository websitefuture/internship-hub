import crypto from "crypto";
import { brain } from "./brain";
import { WHO_LINES } from "./eligibility";
import type { RawListing, RoleKey } from "./types";
import { budgetFor, type Deadline } from "./deadline";

// Free job-search data via Adzuna's public API (free app_id/app_key, no credit card).
// Coverage is real but limited to the countries Adzuna indexes, checked by the caller
// before calling this, so we can tell users honestly when a place has no live data yet.
const ADZUNA_BASE = "https://api.adzuna.com/v1/api/jobs";

export const ADZUNA_COUNTRIES = new Set([
  "gb", "us", "at", "au", "br", "ca", "de", "fr", "in", "it", "mx", "nl", "nz", "pl", "sg", "za", "es", "ch",
]);

interface AdzunaResult {
  id: string | number;
  title?: string;
  company?: { display_name?: string };
  location?: { display_name?: string };
  latitude?: number;
  longitude?: number;
  description?: string;
  category?: { label?: string };
  redirect_url?: string;
  salary_min?: number;
  salary_max?: number;
  salary_is_predicted?: string | number;
  created?: string;
  // Added here: the whole posting was read, not just the 500 characters the API gives.
  full?: boolean;
  tried?: boolean;
}

function guessRemote(text: string): "remote" | "hybrid" | "onsite" {
  const t = text.toLowerCase();
  if (t.includes("hybrid")) return "hybrid";
  if (t.includes("remote") || t.includes("work from home") || t.includes("wfh")) return "remote";
  return "onsite";
}

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;

// Most Adzuna postings route applications through their own redirect_url and never
// mention an email, this only finds one when a listing genuinely includes one in its
// own text, so we never have to invent a contact address that doesn't exist.
function extractEmail(text: string): string | null {
  const m = text.match(EMAIL_RE);
  return m ? m[0] : null;
}

// Words that make a posting belong to a field. Asked for in the search itself: a plain "intern"
// search returns whatever is newest in the city, so a marketing student got nursing and tax.
const SEARCH_WORDS: Record<RoleKey, string> = {
  marketing: "marketing social media content communications brand",
  ops: "operations business administrative office coordinator",
  eng: "software engineer developer IT programming",
  design: "design graphic UX creative",
  data: "data analytics research analyst",
  trades: "electrician plumbing carpentry construction mechanic hvac",
  healthcare: "nursing medical clinical patient healthcare",
  hospitality: "hospitality hotel restaurant events culinary",
  retail: "retail store merchandising sales",
};

// A posting for something other than an intern often mentions interns somewhere in its text.
const INTERN_TITLE = /\b(intern|interns|internship|internships|co-?op|apprentice\w*|trainee|student)\b/i;

// The API cuts every description at 500 characters, which is usually before "must be enrolled in
// a degree program". So the first few postings are read in full from their public Adzuna page
// (allowed by its robots.txt), one at a time with a pause: it refuses bursts, and the first
// refusal ends it. What was read is kept with the day's shared copy of this search.
// Returns whether anything new was read.
// The opening, plus every line that says who may apply, however far down it is.
function keepWho(text: string): string {
  const lines = text.slice(1500).match(WHO_LINES) ?? [];
  return `${text.slice(0, 1500)} ... ${lines.join(" ... ")}`.slice(0, 6000);
}
const READ_MAX = 10;
const READ_PAUSE_MS = 700;
async function readPostings(found: AdzunaResult[], words: string, deadline?: Deadline): Promise<boolean> {
  const wanted = words.toLowerCase().split(" ").filter((w) => w.length > 3);
  const onTopic = (r: AdzunaResult) => Number(wanted.some((w) => r.title?.toLowerCase().includes(w)));
  const seen = new Set<string>();
  const sorted = [...found].sort((a, b) => onTopic(b) - onTopic(a));
  // A different employer each first, then second openings at the same ones.
  const first = sorted.filter((r) => !seen.has(r.company?.display_name ?? "") && Boolean(seen.add(r.company?.display_name ?? "")));
  const queue = [...first, ...sorted.filter((r) => !first.includes(r))].filter((r) => !r.tried).slice(0, READ_MAX);
  let read = false;
  let slowed = false;
  for (const r of queue) {
    // Leave time for the distances that still have to be worked out.
    if (deadline && deadline.remaining() < 9_000) break;
    try {
      const res = await fetch(`https://www.adzuna.com/details/${r.id}`, { headers: { "User-Agent": "internship-nest/1.0 (+https://internshipnest.com)" }, signal: AbortSignal.timeout(budgetFor(4000, deadline)) });
      if (res.status === 429 && !slowed) {
        // Asked to slow down: one longer pause, then carry on with the next. A second time ends it.
        slowed = true;
        await new Promise((done) => setTimeout(done, 3_000));
        continue;
      }
      if (!res.ok) break;
      r.tried = true;
      read = true;
      const body = /<section[^>]*class="[^"]*adp-body[^"]*"[^>]*>([\s\S]*?)<\/section>/.exec(await res.text())?.[1];
      const text = body?.replace(/<[^>]+>/g, " ").replace(/&#0?39;|&rsquo;/g, "'").replace(/&amp;/g, "&").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();
      if (text && text.length > 600) {
        r.description = keepWho(text);
        r.full = true;
      }
    } catch {
      break;
    }
    await new Promise((done) => setTimeout(done, READ_PAUSE_MS));
  }
  return read;
}

export async function searchInternships(opts: {
  countryCode: string;
  cityLabel: string;
  roles?: RoleKey[];
  roleOther?: string;
  withinMiles?: number;
  wantsRemote?: boolean;
  // Read the top postings in full to learn who can apply. Slower, so asked for separately.
  readFull?: boolean;
  // Also search for postings that mention high school, which are a handful among hundreds.
  hs?: boolean;
  deadline?: Deadline;
}): Promise<RawListing[]> {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
  if (!appId || !appKey) throw new Error("Adzuna credentials not configured");

  const cc = opts.countryCode.toLowerCase();
  if (!ADZUNA_COUNTRIES.has(cc)) return [];

  const words = [...(opts.roles ?? []).map((r) => SEARCH_WORDS[r]), (opts.roleOther ?? "").replace(/[^\p{L}\p{N} ]+/gu, " ").trim()].filter(Boolean).join(" ");
  const params = new URLSearchParams({ results_per_page: "50", what: opts.wantsRemote ? "intern remote" : "intern", "content-type": "application/json" });
  if (words) params.set("what_or", words);
  if (!opts.wantsRemote) {
    params.set("where", opts.cityLabel);
    params.set("distance", String(Math.round(Math.max(10, opts.withinMiles ?? 30) * 1.609)));
  }
  // The free key allows a limited number of searches a day, so everyone asking the same thing in
  // the same town on the same day shares one. The key holds no address, only the town's name.
  const key = "jobs5:" + crypto.createHash("sha256").update(`${new Date().toISOString().slice(0, 10)}|${cc}|${params}${opts.hs ? "|hs" : ""}`).digest("hex");
  const cached = await brain<{ value: AdzunaResult[] | null }>("/cache/get", { key }, 3_000).catch(() => ({ value: null }));
  let found = cached.value;
  if (!found) {
    const ask = async (p: URLSearchParams): Promise<AdzunaResult[]> => {
      const res = await fetch(`${ADZUNA_BASE}/${cc}/search/1?${p}&app_id=${appId}&app_key=${appKey}`, { signal: AbortSignal.timeout(budgetFor(12000, opts.deadline)) });
      if (!res.ok) throw new Error(`Adzuna ${res.status}`);
      const data = (await res.json()) as { results?: AdzunaResult[] };
      return Array.isArray(data.results) ? data.results.filter((r) => INTERN_TITLE.test(r.title ?? "")) : [];
    };
    const named = new URLSearchParams(params);
    named.set("what_phrase", "high school");
    const [plain, school] = await Promise.all([ask(params), opts.hs ? ask(named).catch(() => []) : []]);
    // The ones that mention high school go first, so they are also the first to be read.
    const ids = new Set(school.map((r) => String(r.id)));
    found = [...school, ...plain.filter((r) => !ids.has(String(r.id)))];
  }
  const learned = opts.readFull && (await readPostings(found, words, opts.deadline));
  if (found.length && (learned || !cached.value)) await brain("/cache/put", { key, value: found }, 3_000).catch(() => {});
  const pages = [found];
  const seen = new Map<string, RawListing>();

  for (const page of pages) {
    for (const r of page) {
      const id = String(r.id);
      if (seen.has(id)) continue;
      const description = (r.description ?? "").replace(/\s+/g, " ").trim();
      const combinedText = `${r.title ?? ""} ${description}`;
      // Adzuna pins jobs listed only as "International" onto the district of that name in Seattle.
      // They are overseas or remote, so they get no location rather than a false short distance.
      const nowhere = /^International\b(?! District)/i.test(r.location?.display_name ?? "");
      seen.set(id, {
        id,
        title: r.title ?? "Internship",
        company: r.company?.display_name ?? "Company not listed",
        // "Santa Clara, Santa Clara County" says the same thing twice.
        locationLabel: r.location?.display_name?.replace(/^(.+?), [^,]* County$/, "$1") ?? opts.cityLabel,
        lat: !nowhere && typeof r.latitude === "number" ? r.latitude : null,
        lng: !nowhere && typeof r.longitude === "number" ? r.longitude : null,
        description,
        category: r.category?.label ?? "",
        url: r.redirect_url ?? "",
        salaryMin: typeof r.salary_min === "number" ? r.salary_min : null,
        salaryMax: typeof r.salary_max === "number" ? r.salary_max : null,
        salaryIsPredicted: r.salary_is_predicted === "1" || r.salary_is_predicted === 1,
        created: r.created ?? null,
        remoteGuess: guessRemote(combinedText),
        unpaidMentioned: combinedText.toLowerCase().includes("unpaid"),
        contactEmail: extractEmail(combinedText),
        fullText: r.full,
      });
    }
  }

  return Array.from(seen.values());
}
