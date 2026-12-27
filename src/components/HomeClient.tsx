"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { signIn, signOut, useSession } from "next-auth/react";
import type { DialPoint } from "@/components/Dial";
import { Pin } from "@/components/nest/Brand";
import { Landing } from "@/components/nest/Landing";
import { Matches, type LeadKind, type PartState } from "@/components/nest/Matches";
import { PitchPanel } from "@/components/nest/PitchPanel";
import { Practice } from "@/components/nest/Practice";
import { Pro } from "@/components/nest/Pro";
import { followUpDue, Tracker } from "@/components/nest/Tracker";
import { aiErrorText, fetchLearned, fetchPitch, forgetReplies, reportReply } from "@/lib/clientApi";
import { NO_DETAILS, type Details, type EmailContext } from "@/lib/email";
import { GMAIL_SCOPE, GMAIL_SEND } from "@/lib/flags";
import { bearing } from "@/lib/geo";
import { rankWithLearning, type Ranked } from "@/lib/learning";
import { QUESTIONS } from "@/lib/questions";
import { radiusMilesForAnswers, SCAN_FREE, SCAN_PRO, searchOsmFromBrowser, slimElements, type OverpassElement } from "@/lib/overpass";
import { load, save } from "@/lib/storage";
import type { Answers, GeoResult, Learned, LocationAnswer, Pitch, Question, ReplyResult, RoleKey, ScoredListing, TrackItem, UserProfile } from "@/lib/types";

type View = "landing" | "auth" | "q" | "res" | "track" | "practice" | "pro";
type TrackerState = { items: Record<string, TrackItem>; pro: boolean };
const EMPTY_TRACKER: TrackerState = { items: {}, pro: false };
// How many websites the AI reads by itself after a search, and per press of "Read more".
const READ_SIZE: Record<LeadKind, number> = { company: 4, project: 2 };
type Found = Record<"posted" | "cold", PartState>;
const DONE: Found = { posted: "done", cold: "done" };

// What a small business could use from someone with each interest.
const HELP: Record<RoleKey, string> = {
  marketing: "run their Instagram",
  ops: "help run the business day to day",
  eng: "fix up their website",
  design: "design flyers and menus",
  data: "organize their data and research",
  trades: "help with hands-on work",
  healthcare: "help at the front desk",
  hospitality: "help with food and events",
  retail: "help customers",
};
// The same interests as they read in a sentence: "openings in marketing", "learn marketing".
const FIELD: Record<RoleKey, string> = {
  marketing: "marketing",
  ops: "business operations",
  eng: "tech and engineering",
  design: "design",
  data: "data and research",
  trades: "hands-on trades",
  healthcare: "healthcare",
  hospitality: "food and hospitality",
  retail: "retail",
};
const perRole = (a: Answers, words: Record<RoleKey, string>, own: (x: string) => string): string[] =>
  (a.role ?? []).map((r) => (r === "other" ? ((a.roleOther ?? "").trim() ? own((a.roleOther ?? "").trim()) : "") : words[r])).filter(Boolean);
const fieldText = (a: Answers): string => {
  const f = perRole(a, FIELD, (x) => x.toLowerCase());
  return f.length > 2 ? "the fields you picked" : f.join(" and ") || "your field";
};
const remoteOnly = (a: Answers) => a.mode === "remote" || a.how === "none";
const WHEN: Record<string, string> = { sum27: "for summer 2027", school: "during the school year", asap: "soon", flex: "" };
const emailContext = (a: Answers): EmailContext => ({
  hs: a.stage === "hs",
  field: perRole(a, FIELD, (x) => x.toLowerCase()).slice(0, 2).join(" and ") || "this work",
  when: [remoteOnly(a) ? "working remotely" : "", WHEN[a.when ?? "flex"] ?? ""].filter(Boolean).join(" "),
});
// Lists saved before results came in three kinds can't be shown properly, so they are run again.
const current = (list: ScoredListing[] | null | undefined): list is ScoredListing[] => Boolean(list?.length && list.every((c) => c.kind));

const GUEST: UserProfile = { name: "Guest", email: "" };

function csvDownload(res: ScoredListing[]) {
  const rows: (string | number)[][] = [["Rank", "Kind", "Title", "Company", "Miles", "Location", "Score", "Link"]];
  res.slice(0, 150).forEach((c, i) => {
    rows.push([i + 1, c.kind === "posted" ? "Internship" : c.kind === "company" ? "Company to email" : "Small business", c.kind === "posted" ? c.title : "", c.company, c.d === null ? "Remote" : Math.round(c.d), c.locationLabel, c.s, c.url || c.websiteUrl || ""]);
  });
  const csv = rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "internship-shortlist.csv";
  a.click();
}

// First question the student has not answered yet, so a half-finished form resumes where it
// stopped instead of making them click past what they already told us.
function firstUnanswered(answers: Answers): number {
  const i = QUESTIONS.findIndex((q) => isAnswerEmpty(q, answers));
  return i === -1 ? 0 : i;
}

// firstUnanswered() returns 0 both for "the very first question is blank" and for "nothing is
// blank", so it cannot be used to tell whether a returning student is actually finished. That
// ambiguity is what sent someone with every answer saved back to question one.
function allAnswered(answers: Answers): boolean {
  return QUESTIONS.every((q) => !isAnswerEmpty(q, answers));
}

function isAnswerEmpty(q: Question, answers: Answers): boolean {
  const v = answers[q.k];
  if (q.type === "many") return !(Array.isArray(v) && v.length);
  return !v;
}
// What gets saved (in this browser, or to a signed-in account) is a coarsened copy of the
// answers: the location rounded to three decimals, about 100 metres. The search itself uses the
// exact point for the visit it runs, but a saved copy has no reason to pinpoint a student's home,
// and most students using this are minors. A tenth of a mile changes no ranking.
function forStorage(a: Answers): Answers {
  if (!a.loc) return a;
  const r = (v: number) => Math.round(v * 1000) / 1000;
  return { ...a, loc: { ...a.loc, lat: r(a.loc.lat), lng: r(a.loc.lng) } };
}

export default function HomeClient() {
  const { data: session, status } = useSession();
  const [view, setView] = useState<View>("landing");
  const [user, setUser] = useState<UserProfile | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [qIndex, setQIndex] = useState(0);
  const [qHint, setQHint] = useState("");
  const [results, setResults] = useState<ScoredListing[] | null>(null);
  const [coverage, setCoverage] = useState(true);
  // The two halves of a search run side by side and arrive on their own.
  const [found, setFound] = useState<Found>(DONE);
  const placeRef = useRef<{ town?: string; countryCode?: string }>({});
  const [checking, setChecking] = useState(false);
  const [searchId, setSearchId] = useState(0);
  const searchRef = useRef(0);
  const partsRef = useRef<Record<"posted" | "cold", ScoredListing[] | null>>({ posted: null, cold: null });
  // runSearch is declared further down the component, and the post-sign-in effect above needs
  // to start it. Held in a ref, refreshed in an effect rather than during render, because
  // writing a ref while rendering is exactly the mistake React warns about.
  const runSearchRef = useRef<((a: Answers, u: UserProfile) => Promise<void>) | null>(null);
  const [hsCity, setHsCity] = useState("");
  const [openFor, setOpenFor] = useState<ScoredListing | null>(null);
  // Whether the list on screen came from a Nest Pro wide search.
  const [wide, setWide] = useState(false);
  const [pitches, setPitches] = useState<Record<string, Pitch>>({});
  const [reading, setReading] = useState<Record<string, boolean>>({});
  const [pitchError, setPitchError] = useState<Record<string, string>>({});
  const [learned, setLearned] = useState<Learned | null>(null);
  const [tracker, setTracker] = useState<TrackerState>(EMPTY_TRACKER);
  const [details, setDetails] = useState<Details>(NO_DETAILS);
  // Businesses whose websites the AI has read, or is reading, for this search.
  const [readIds, setReadIds] = useState<string[]>([]);
  const readIdsRef = useRef<string[]>([]);
  const [batching, setBatching] = useState<Record<LeadKind, boolean>>({ company: false, project: false });
  // The emails being reviewed one after another, when the student pressed "Review emails".
  const [queue, setQueue] = useState<string[]>([]);
  // Set on the way back from connecting Gmail, to return to the email being approved.
  const [reopen, setReopen] = useState("");
  const [practiceId, setPracticeId] = useState("");
  const [now, setNow] = useState(0);
  const [locMsg, setLocMsg] = useState<{ text: string; err?: boolean } | null>(null);
  const [geoBusy, setGeoBusy] = useState(false);
  const [computing, setComputing] = useState(false);
  const [citySearch, setCitySearch] = useState("");
  const [cityResults, setCityResults] = useState<GeoResult[]>([]);
  const [cityLoading, setCityLoading] = useState(false);
  const cityDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Real browser history: every navigation (question step, view change) is a real entry, so
  // the back/forward buttons and the browser's back gesture work like on any other site,
  // instead of the whole app being invisible to history because it's one client-rendered page.
  const skipPushRef = useRef(false);
  // useSession() hands back a fresh object on every render, so an effect depending on the
  // session itself re-runs forever: it refetches, setUser renders, the effect fires again.
  // Signing in looked like it did nothing because the page was thrashing. Keyed on the
  // account's email instead, and this records which account has already been set up.
  const authHandledRef = useRef<string | null>(null);
  // Lets the post-auth effect read the current view without going stale in its closure.
  const viewRef = useRef(view);
  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  function go(nextView: View, nextQIndex = 0) {
    setView(nextView);
    window.scrollTo(0, 0);
    if (nextView === "q") setQIndex(nextQIndex);
    if (!skipPushRef.current) {
      window.history.pushState({ view: nextView, qIndex: nextQIndex }, "");
    }
    skipPushRef.current = false;
  }

  useEffect(() => {
    window.history.replaceState({ view: "landing", qIndex: 0 }, "");
    const onPop = (e: PopStateEvent) => {
      const s = (e.state as { view: View; qIndex: number } | null) || { view: "landing", qIndex: 0 };
      skipPushRef.current = true;
      setView(s.view);
      setQIndex(s.qIndex);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const sessionEmail = session?.user?.email ?? null;
  const sessionName = session?.user?.name ?? null;

  // Answers used to reach the account only when a search completed, so a student who
  // answered six questions and closed the tab came back to an empty form. This persists them
  // as they are given, debounced so that picking options quickly is one write rather than
  // nine. It sends answers alone, which is why the API only overwrites the fields it is given.
  useEffect(() => {
    if (status !== "authenticated") return;
    if (Object.keys(answers).length === 0) return;
    const t = setTimeout(() => {
      fetch("/api/user-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: forStorage(answers) }),
      }).catch(() => {});
    }, 900);
    return () => clearTimeout(t);
  }, [answers, status]);
  useEffect(() => {
    if (status === "loading") return;
    if (status === "authenticated" && sessionEmail) {
      // Only set an account up once. Without this the effect refetches endlessly.
      if (authHandledRef.current === sessionEmail) return;
      authHandledRef.current = sessionEmail;
      const syncUser = (loc?: LocationAnswer | null) =>
        setUser((prev) => ({
          name: sessionName ?? "You",
          email: sessionEmail,
          lat: loc?.lat ?? prev?.lat,
          lng: loc?.lng ?? prev?.lng,
        }));
      // Google returns the browser through a full page load, so React state is gone and the
      // view has reset to the landing page. Signing in therefore looked like it did nothing:
      // the account was live, but the student was staring at the screen they started on.
      // signIn() tags the return trip so a real sign-in can be told apart from someone simply
      // reloading the home page, who should be left where they are.
      const justSignedIn = new URLSearchParams(window.location.search).get("signedin") === "1";
      const gmailFor = new URLSearchParams(window.location.search).get("gmail");
      const clearMarker = () => {
        if (justSignedIn || gmailFor) window.history.replaceState(null, "", window.location.pathname);
      };
      // Set the account up from the session straight away, and move off the sign-in screen
      // before anything touches the network. Everything below used to sit inside the fetch
      // callback, so `user` stayed null for as long as that request took, and "Get started"
      // sends a null user to the sign-in screen: a student who had just signed in was asked
      // to sign in again, then landed on question one partway through the second attempt as
      // the first request finally came back.
      syncUser();
      if (gmailFor) setReopen(gmailFor);
      else if (justSignedIn || viewRef.current === "auth") go("q", 0);
      clearMarker();

      fetch("/api/user-data")
        .then((r) => r.json())
        .then((data: { answers?: Answers | null; results?: ScoredListing[] | null; tracker?: TrackerState | null }) => {
          syncUser(data.answers?.loc);
          // Pitches written before signing in on this browser are kept, and the newer copy of
          // each business wins.
          if (data.tracker?.items) {
            const remote = data.tracker;
            setTracker((local) => {
              const items = { ...remote.items };
              for (const [id, t] of Object.entries(local.items)) if (!items[id] || items[id].updatedAt < t.updatedAt) items[id] = t;
              return { items, pro: local.pro || remote.pro };
            });
          }
          // Work done as a guest is not lost by signing in: with nothing saved on the account yet,
          // this browser's answers and list carry over.
          if (!data.answers) {
            data.answers = load<Answers>("answers");
            data.results = load<ScoredListing[]>("results");
            syncUser(data.answers?.loc);
          }
          if (data.answers) setAnswers(data.answers);
          // Restore straight to the shortlist instead of making a returning user click
          // through all nine questions again just to see the answers they already gave.
          if (current(data.results)) {
            setResults(data.results);
            partsRef.current = { posted: data.results.filter((c) => c.kind === "posted"), cold: data.results.filter((c) => c.kind !== "posted") };
            setCoverage(true);
            if (data.answers?.loc) setHsCity(data.answers.loc.label);
            // The only navigation left here: a returning account goes to the shortlist it
            // already has rather than answering all nine questions again.
            go("res");
          } else if (data.answers && allAnswered(data.answers) && data.answers.loc) {
            // Every question already answered, but no shortlist saved against the account:
            // that is what happens when the search failed the last time round. Run it for
            // them rather than walking them back through answers they have already given.
            const saved = data.answers.loc;
            runSearchRef.current?.(data.answers, {
              name: sessionName ?? "You",
              email: sessionEmail,
              lat: saved.lat,
              lng: saved.lng,
            });
          } else if (data.answers && viewRef.current === "q") {
            // Half-finished form: pick up where they stopped rather than at question one.
            go("q", firstUnanswered(data.answers));
          }
        })
        // Saved data is a nicety. Losing it must not affect where the student ends up, which
        // has already been decided above.
        .catch(() => {});
    } else {
      Promise.resolve().then(() => {
        const saved = load<UserProfile>("profile");
        const a = load<Answers>("answers");
        // Older versions asked guests for a name and an email and kept them here, unused. They
        // are dropped on the next visit, and saved locations coarsened the same way as new ones.
        const p = saved ? GUEST : null;
        if (saved && (saved.name !== GUEST.name || saved.email)) save("profile", GUEST);
        if (a?.loc && forStorage(a).loc!.lat !== a.loc.lat) save("answers", forStorage(a));
        if (p) setUser(a?.loc ? { ...p, lat: a.loc.lat, lng: a.loc.lng } : p);
        if (a) setAnswers(a);
        const r = load<ScoredListing[]>("results");
        if (current(r) && a?.loc) {
          setResults(r);
          partsRef.current = { posted: r.filter((c) => c.kind === "posted"), cold: r.filter((c) => c.kind !== "posted") };
          setCoverage(true);
          setHsCity(a.loc.label);
          go("res");
        } else if (r?.length && a?.loc && p && allAnswered(a)) {
          void runSearchRef.current?.(a, p);
        }
      });
    }
    // Keyed on primitives rather than the session object, whose identity changes every render.
  }, [status, sessionEmail, sessionName]);

  // Right-to-delete, promised in the privacy policy. Two steps so a stray click can't wipe a
  // saved shortlist. Only shown when signed in, a guest's data never leaves their browser,
  // so "Change answers" and clearing site data already cover them.
  const [delState, setDelState] = useState<"idle" | "confirm" | "working" | "done" | "err">("idle");

  async function deleteSavedData() {
    setDelState("working");
    try {
      const r = await fetch("/api/user-data", { method: "DELETE" });
      if (!r.ok) throw new Error(String(r.status));
      await forgetReplies();
      setTracker(EMPTY_TRACKER);
      save("tracker", null);
      setDelState("done");
    } catch {
      setDelState("err");
    }
  }

  async function handleSignOut() {
    if (status === "authenticated") await signOut({ redirect: false });
    // For a guest this button is "Clear my data", which includes the replies they reported.
    else await forgetReplies().catch(() => {});
    setUser(null);
    setAnswers({});
    setResults(null);
    setPitches({});
    setTracker(EMPTY_TRACKER);
    setDetails(NO_DETAILS);
    searchRef.current++;
    setComputing(false);
    markRead([]);
    for (const k of ["profile", "answers", "results", "pitches", "scout", "read", "tracker", "details"]) save(k, null);
    authHandledRef.current = null;
    go("landing");
  }

  // Guests are asked for nothing. The name and email this used to collect were never used for
  // anything but the initial in the corner, and most of the people using this are minors.
  function createProfile() {
    setUser(GUEST);
    save("profile", GUEST);
    go("q", 0);
  }

  // ---------- pitches, tracker and learning ----------

  // Load what this browser remembers, then keep it saved as it changes.
  const restoredRef = useRef(false);
  useEffect(() => {
    void Promise.resolve().then(() => {
      setNow(Date.now());
      const t = load<TrackerState>("tracker");
      if (t?.items) setTracker((cur) => ({ items: { ...t.items, ...cur.items }, pro: t.pro || cur.pro }));
      setDetails({ ...NO_DETAILS, ...(load<Details>("details") ?? {}) });
      setPitches((cur) => ({ ...(load<Record<string, Pitch>>("pitches") ?? {}), ...cur }));
      if (!readIdsRef.current.length) setReadIds((readIdsRef.current = load<string[]>("read") ?? []));
      restoredRef.current = true;
    });
  }, []);
  useEffect(() => {
    if (!restoredRef.current) return;
    save("tracker", tracker);
    if (status !== "authenticated" || (!Object.keys(tracker.items).length && !tracker.pro)) return;
    const t = setTimeout(() => {
      fetch("/api/user-data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tracker }) }).catch(() => {});
    }, 1200);
    return () => clearTimeout(t);
  }, [tracker, status]);
  useEffect(() => {
    if (restoredRef.current) save("pitches", pitches);
  }, [pitches]);


  const autoReadRef = useRef<Set<string>>(new Set());
  // Resolves to false only when a readable website was asked for and there was none.
  async function readBusiness(c: ScoredListing, needSite = false, a: Answers = answers): Promise<boolean> {
    if (autoReadRef.current.has(c.id)) return true;
    autoReadRef.current.add(c.id);
    setReading((r) => ({ ...r, [c.id]: true }));
    setPitchError((e) => ({ ...e, [c.id]: "" }));
    try {
      const pitch = await fetchPitch(c, c.kind === "company" ? perRole(a, FIELD, (x) => x) : perRole(a, HELP, (x) => `help with ${x}`).slice(0, 2), a.stage !== "hs", needSite);
      if (!pitch) {
        autoReadRef.current.delete(c.id);
        return false;
      }
      setPitches((p) => ({ ...p, [c.id]: pitch }));
    } catch (e) {
      autoReadRef.current.delete(c.id);
      setPitchError((x) => ({ ...x, [c.id]: aiErrorText(e) }));
      throw e;
    } finally {
      setReading((r) => ({ ...r, [c.id]: false }));
    }
    return true;
  }

  function refreshLearned(list: ScoredListing[]) {
    fetchLearned(list.filter((c) => c.coldOutreach).map((c) => c.id))
      .then(setLearned)
      .catch(() => {});
  }
  useEffect(() => {
    if (results?.some((c) => c.coldOutreach)) refreshLearned(results);
  }, [results]);

  function updateItem(id: string, patch: Partial<TrackItem>) {
    setTracker((t) => (t.items[id] ? { ...t, items: { ...t.items, [id]: { ...t.items[id], ...patch, updatedAt: Date.now() } } } : t));
  }
  function saveItem(c: ScoredListing, patch: Partial<TrackItem> & { subject: string; body: string }) {
    const p = pitches[c.id];
    setTracker((t) => {
      const cur = t.items[c.id];
      const item: TrackItem = { ...(cur ?? { status: "draft" as const, project: p?.project, offer: p?.offer, listing: c }), ...patch, updatedAt: Date.now() };
      return { ...t, items: { ...t.items, [c.id]: item } };
    });
  }
  function reply(id: string, r: ReplyResult | null) {
    const c = tracker.items[id]?.listing;
    updateItem(id, { status: r ?? "sent" });
    if (c?.coldOutreach) {
      reportReply(c, r)
        .then(() => results && refreshLearned(results))
        .catch(() => {});
    }
  }
  function markRead(ids: string[]) {
    readIdsRef.current = ids;
    setReadIds(ids);
    save("read", ids);
  }
  // Worth reading: has a website, is not a chain, and has not been emailed already.
  const unread = (kind: LeadKind, list: ScoredListing[]) =>
    list.filter((c) => c.kind === kind && c.websiteUrl && !c.chain && !readIdsRef.current.includes(c.id) && (tracker.items[c.id]?.status ?? "draft") === "draft");
  // Reads the next few websites and writes an email for each, two at a time so they appear steadily.
  async function readMore(kind: LeadKind, list: ScoredListing[], a: Answers = answers) {
    const run = searchRef.current;
    const pool = unread(kind, list);
    const waiting = pool.slice(0, READ_SIZE[kind]);
    // Some websites refuse to be read. Those are swapped for the next place on the list, because
    // an email that can't mention anything real about a business isn't worth sending.
    const spare = pool.slice(READ_SIZE[kind], READ_SIZE[kind] * 3);
    if (!waiting.length) return;
    setBatching((b) => ({ ...b, [kind]: true }));
    markRead([...readIdsRef.current, ...waiting.map((c) => c.id)]);
    const worker = async () => {
      for (let c = waiting.shift(); c && run === searchRef.current; c = waiting.shift()) {
        const id = c.id;
        try {
          if ((await readBusiness(c, true, a)) || run !== searchRef.current) continue;
        } catch {
          // The AI is out of its free allowance or down. Stop, and leave the rest to be read later.
          if (run !== searchRef.current) return;
          const left = new Set([id, ...waiting.splice(0).map((x) => x.id)]);
          markRead(readIdsRef.current.filter((x) => !left.has(x)));
          return;
        }
        const swap = spare.shift();
        markRead(readIdsRef.current.flatMap((x) => (x === id ? (swap ? [swap.id] : []) : [x])));
        if (swap) waiting.push(swap);
      }
    };
    await Promise.all([worker(), worker()]);
    if (run === searchRef.current) setBatching((b) => ({ ...b, [kind]: false }));
  }
  function nextInQueue(after: string) {
    const rest = queue.slice(queue.indexOf(after) + 1);
    const c = everyone.find((x) => x.id === rest[0]);
    if (c) openListing(c);
    else setQueue([]);
    return Boolean(c);
  }
  function connectGmail(id: string) {
    void signIn("google", { callbackUrl: `/?gmail=${encodeURIComponent(id)}` }, { scope: `openid email profile ${GMAIL_SCOPE}`, include_granted_scopes: "true", prompt: "consent" });
  }

  function openListing(c: ScoredListing) {
    setOpenFor(c);
    if (c.coldOutreach && !pitches[c.id]) readBusiness(c).catch(() => {});
  }

  const currentQ = QUESTIONS[qIndex];

  useEffect(() => {
    const t = reopen ? tracker.items[reopen] : undefined;
    if (!t) return;
    void Promise.resolve().then(() => {
      setReopen("");
      setOpenFor(t.listing);
    });
  }, [reopen, tracker]);

  function setAnswer<K extends keyof Answers>(key: K, value: Answers[K]) {
    setAnswers((prev) => ({ ...prev, [key]: value }));
  }

  function toggleMany(key: keyof Answers, value: string, max?: number) {
    setAnswers((prev) => {
      const cur = (prev[key] as string[] | undefined) || [];
      let next: string[];
      if (cur.includes(value)) next = cur.filter((x) => x !== value);
      else {
        next = max && cur.length >= max ? cur.slice(1).concat(value) : cur.concat(value);
      }
      return { ...prev, [key]: next };
    });
  }

  function useGeolocation() {
    if (!navigator.geolocation) {
      setLocMsg({ text: "This browser can't share a location. Search for a city instead.", err: true });
      return;
    }
    setGeoBusy(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setGeoBusy(false);
        setAnswer("loc", { lat: p.coords.latitude, lng: p.coords.longitude, label: "your current location", exact: true });
        setCitySearch("");
        setCityResults([]);
        setLocMsg({ text: "Using your current location." });
      },
      (e) => {
        setGeoBusy(false);
        const m =
          e.code === 1
            ? "You blocked location access. Search for a city below instead, it works just as well."
            : "Couldn't get a location. Search for a city below.";
        setLocMsg({ text: m, err: true });
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  function onCityInput(v: string) {
    setCitySearch(v);
    if (cityDebounceRef.current) clearTimeout(cityDebounceRef.current);
    if (v.trim().length < 3) {
      setCityResults([]);
      return;
    }
    cityDebounceRef.current = setTimeout(() => {
      setCityLoading(true);
      fetch(`/api/geocode?q=${encodeURIComponent(v)}`)
        .then((r) => r.json())
        .then((data) => setCityResults(data.results || []))
        .catch(() => setCityResults([]))
        .finally(() => setCityLoading(false));
    }, 400);
  }

  function pickPlace(g: GeoResult) {
    setAnswer("loc", { lat: g.lat, lng: g.lng, label: g.label, exact: false, town: g.town, countryCode: g.countryCode });
    setLocMsg({ text: `Using ${g.fullLabel}.` });
    setCitySearch(g.label);
    setCityResults([]);
  }

  // The search, separated from the question flow that used to contain it. A returning account
  // with a full set of answers and no saved shortlist needs to run exactly this, and making
  // them press Next through nine questions they had already answered to get there was the
  // complaint.
  useEffect(() => {
    runSearchRef.current = runSearch;
  });

  // Two searches side by side: posted internships, and businesses to write to. Internships usually
  // arrive in a few seconds and go on screen at once; the free map service takes longer.
  async function runSearch(a: Answers, finalUser: UserProfile, pro = false) {
    const id = ++searchRef.current;
    partsRef.current = { posted: null, cold: null };
    placeRef.current = {};
    setSearchId(id);
    setUser(finalUser);
    setComputing(true);
    setResults(null);
    setFound({ posted: "loading", cold: "loading" });
    setBatching({ company: false, project: false });
    setPitches({});
    setPitchError({});
    setReading({});
    setWide(pro);
    setChecking(false);
    markRead([]);
    save("pitches", null);
    save("results", null);
    if (status !== "authenticated") {
      save("profile", finalUser);
      save("answers", forStorage(a));
    }
    autoReadRef.current = new Set();
    await Promise.all([runPart("posted", a, pro, id), runPart("cold", a, pro, id)]);
  }

  async function runPart(part: "posted" | "cold", a: Answers, pro: boolean, id = searchRef.current) {
    const loc = a.loc!;
    setFound((f) => ({ ...f, [part]: "loading" }));
    let list: ScoredListing[] = [];
    let failed = false;
    try {
      // The slow OpenStreetMap query runs here in the browser, which has no time limit, and the
      // server only scores the records (see lib/overpass.ts for why). If it fails, the server
      // still tries on its own.
      let osm: OverpassElement[] | undefined;
      if (part === "cold") {
        const roles = (a.role || []).filter((r): r is RoleKey => r !== "other");
        const other = (a.role || []).includes("other") ? a.roleOther : "";
        osm = await searchOsmFromBrowser(loc.lat, loc.lng, radiusMilesForAnswers(a.max), roles, other, pro ? SCAN_PRO : SCAN_FREE)
          .then(slimElements)
          .catch(() => undefined);
      }
      if (id !== searchRef.current) return;
      const res = await fetch("/api/search-live", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: a, loc, osm, pro, cold: part === "cold" }),
      });
      const data = (await res.json()) as { results?: ScoredListing[]; error?: string; coverage?: boolean; hsCity?: string; town?: string; countryCode?: string };
      if (id !== searchRef.current) return;
      list = data.results ?? [];
      // An empty list because the search could not run is a different thing from an empty list
      // because nowhere matched, and each says so on the page.
      failed = Boolean(data.error) && !list.length;
      if (part === "posted") setCoverage(data.coverage !== false);
      if (data.hsCity ?? data.town) setHsCity(data.hsCity ?? data.town!);
      if (data.town && data.countryCode) placeRef.current = { town: data.town, countryCode: data.countryCode };
    } catch {
      failed = true;
    }
    if (id !== searchRef.current) return;
    const parts = partsRef.current;
    const first = !parts.posted && !parts.cold;
    parts[part] = list;
    setFound((f) => ({ ...f, [part]: failed ? "failed" : "done" }));
    const all = [...(parts.posted ?? []), ...(parts.cold ?? [])];
    setResults(all);
    if (first) {
      setComputing(false);
      if (viewRef.current !== "res") go("res");
    }
    // Who can apply is usually further down a posting than the search shows, so for a high
    // schooler the top ones are read in full once the list is on screen.
    if (part === "posted" && list.length && a.stage === "hs") void checkPostings(a, id);
    if (part === "cold" && list.length) {
      void readMore("company", list, a);
      if (!remoteOnly(a)) void readMore("project", list, a);
    }
    keepResults(a);
  }

  async function checkPostings(a: Answers, id: number) {
    setChecking(true);
    try {
      const show = (posted: ScoredListing[]) => {
        partsRef.current.posted = posted;
        setResults([...posted, ...(partsRef.current.cold ?? [])]);
      };
      const unknown = (l: ScoredListing[]) => l.filter((c) => c.openTo === "unknown").length;
      // About ten postings a round. Labels fill in where they stand, and the list is put in its
      // final order once at the end, so it doesn't keep moving under the student.
      let latest: ScoredListing[] = [];
      let left = unknown(partsRef.current.posted ?? []);
      for (let round = 0; round < 4 && left > 0; round++) {
        const res = await fetch("/api/search-live", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: a, loc: { ...a.loc, ...placeRef.current }, read: true }),
        });
        const list = ((await res.json()) as { results?: ScoredListing[] }).results ?? [];
        if (id !== searchRef.current) return;
        if (!list.length) break;
        latest = list;
        const byId = new Map(list.map((c) => [c.id, c]));
        show((partsRef.current.posted ?? []).map((c) => byId.get(c.id) ?? c));
        const now = unknown(list);
        if (now >= left) break;
        left = now;
      }
      if (latest.length) {
        show(latest);
        keepResults(a);
      }
    } catch {
      // The list already on screen stands, with "Check who can apply" on it.
    } finally {
      if (id === searchRef.current) setChecking(false);
    }
  }

  // Saved once both halves are in, so a reload never restores half a list.
  function keepResults(a: Answers) {
    const { posted, cold } = partsRef.current;
    if (!posted || !cold || !(posted.length + cold.length)) return;
    const all = [...posted, ...cold];
    if (status === "authenticated") {
      fetch("/api/user-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: forStorage(a), results: all.slice(0, 200) }),
      }).catch(() => {});
    } else save("results", all);
  }

  async function goNext() {
    const q = currentQ;
    if (isAnswerEmpty(q, answers)) {
      setQHint(q.type === "loc" ? "Choose a location to continue." : "Pick at least one.");
      return;
    }
    setQHint("");
    if (qIndex < QUESTIONS.length - 1) {
      go("q", qIndex + 1);
      return;
    }

    await searchAgain(false);
  }

  function searchAgain(pro: boolean) {
    const loc = answers.loc!;
    return runSearch(answers, { ...(user ?? GUEST), lat: loc.lat, lng: loc.lng }, pro);
  }

  function goBack() {
    if (qIndex > 0) {
      setQHint("");
      go("q", qIndex - 1);
    }
  }

  const place = answers.loc?.exact ? hsCity || "you" : (answers.loc?.label ?? "you");
  // Internships keep the order the server gave them (who can apply, then match, no employer
  // twice in a row). Businesses are re-ranked here by what students have reported back.
  const ranked = useMemo(() => {
    const cold = rankWithLearning((results ?? []).filter((c) => c.coldOutreach), learned, pitches);
    return {
      posted: (results ?? []).filter((c) => !c.coldOutreach).map((c): Ranked => ({ ...c, base: c.s, yesHere: 0, tagNote: "" })),
      company: cold.filter((c) => c.kind === "company"),
      project: cold.filter((c) => c.kind === "project"),
    };
  }, [results, learned, pitches]);
  const everyone = [...ranked.posted, ...ranked.company, ...(remoteOnly(answers) ? [] : ranked.project)];
  const reports = Object.values(learned?.tags ?? {}).reduce((n, t) => n + t.total, 0);
  const items = Object.values(tracker.items);
  const due = items.filter((t) => followUpDue(t, now)).length;

  const dial: DialPoint[] = useMemo(() => {
    if (user?.lat === undefined || user.lng === undefined) return [];
    const lim = radiusMilesForAnswers(answers.max);
    return [...ranked.posted, ...ranked.company, ...ranked.project].slice(0, 200).map((c) => ({
      label: c.coldOutreach ? c.company : c.title,
      d: c.d,
      b: c.lat === null || c.lng === null ? 0 : bearing(user.lat!, user.lng!, c.lat, c.lng),
      lim,
      top: c.kind === "posted",
    }));
  }, [ranked, user, answers.max]);

  function reviewEmails(kind: LeadKind) {
    const rank = { good: 0, possible: 1, long: 2 };
    const list = ranked[kind]
      .filter((c) => readIds.includes(c.id) && pitches[c.id] && pitches[c.id].fit !== "long" && (tracker.items[c.id]?.status ?? "draft") === "draft")
      .sort((x, y) => rank[pitches[x.id].fit] - rank[pitches[y.id].fit]);
    setQueue(list.map((c) => c.id));
    if (list[0]) openListing(list[0]);
  }

  const hasList = Boolean(results && user?.lat !== undefined);
  const inApp = hasList || items.length > 0;
  const start = () => go(hasList ? "res" : user ? "q" : "auth");
  const tabs: [View, string][] = [
    ["res", "Matches"],
    ["track", due ? `Tracker (${due} due)` : "Tracker"],
    ["practice", "Practice"],
    ["pro", "Nest Pro"],
  ];

  return (
    <>
      <header className="bar">
        <div className="wrap">
          <button className="brand" onClick={() => go("landing")} aria-label="Internship Nest home">
            <Pin /> Internship Nest
          </button>
          <nav aria-label="Main" className={inApp ? "tabs" : "tabs few"}>
            {(inApp ? tabs : tabs.slice(3)).map(([v, label]) => (
              <button key={v} aria-current={view === v ? "page" : undefined} onClick={() => (v === "res" && !hasList ? start() : go(v))}>
                {label}
              </button>
            ))}
          </nav>
          {user ? (
            <button className="link who" onClick={handleSignOut}>
              {status === "authenticated" ? "Sign out" : "Clear my data"}
            </button>
          ) : (
            <button className="link who" onClick={() => go("auth")}>
              Sign in
            </button>
          )}
        </div>
      </header>

      {view === "landing" && <Landing onStart={start} onPro={() => go("pro")} />}

      {view === "auth" && (
        <main className="wrap app auth">
          <h1>Keep your list, or just look around</h1>
          <div className="auth-two">
            <section>
              <h2>With Google</h2>
              <p>Your answers, matches and tracker are there on any device.</p>
              <button className="gbtn" onClick={() => signIn("google", { callbackUrl: "/?signedin=1" })}>
                <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#4285F4" d="M45 24c0-1.6-.1-2.7-.4-4H24v8h12c-.2 2-1.5 5-4.4 7l6.7 5.2C42.2 36.3 45 30.7 45 24z" />
                  <path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-6.9-5.4C29.7 36.6 27.1 37.4 24 37.4c-5.7 0-10.6-3.8-12.3-9.1l-7.1 5.5C8.1 41.3 15.4 46 24 46z" />
                  <path fill="#FBBC05" d="M11.7 28.3c-.5-1.4-.7-2.8-.7-4.3s.3-2.9.7-4.3l-7.1-5.5C3 17.1 2 20.4 2 24s1 6.9 2.6 9.8l7.1-5.5z" />
                  <path fill="#EA4335" d="M24 10.6c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4 29.9 2 24 2 15.4 2 8.1 6.7 4.6 14.2l7.1 5.5C13.4 14.4 18.3 10.6 24 10.6z" />
                </svg>
                Continue with Google
              </button>
            </section>
            <section>
              <h2>Without an account</h2>
              <p>No name or email. Everything stays in this browser.</p>
              <button className="btn" onClick={createProfile}>
                Continue without an account
              </button>
            </section>
          </div>
          <p className="small">
            By continuing you agree to our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>. You need to be at
            least 13. If you&apos;re under 18, check with a parent or guardian before signing in, sharing your location, or emailing a business.
          </p>
        </main>
      )}

      {computing && (
        <main className="wrap app searching" aria-live="polite">
          <Pin size={44} />
          <h1>Finding internships near you</h1>
          <p>Internships first, in a few seconds. Companies to email follow right after.</p>
          <div className="scan">
            <i />
          </div>
        </main>
      )}

      {view === "q" && !computing && (
        <main className="wrap app q">
          <div className="prog" role="progressbar" aria-valuemin={1} aria-valuemax={QUESTIONS.length} aria-valuenow={qIndex + 1} aria-label="Question">
            <i style={{ width: `${((qIndex + 1) / QUESTIONS.length) * 100}%` }} />
          </div>
          <div className="q-grid">
            <div>
              <h1>{currentQ.t}</h1>
              {currentQ.s && <p>{currentQ.s}</p>}
              <p className="small">
                {qIndex + 1} of {QUESTIONS.length}
              </p>
            </div>
            <div>
              {currentQ.type === "loc" ? (
                <div className="loc">
                  <button className="btn ghost" onClick={useGeolocation}>
                    {geoBusy ? "Waiting for permission" : "Use my current location"}
                  </button>
                  <label htmlFor="citysearch">Or search for a city</label>
                  <div className="citysearch">
                    <input id="citysearch" type="text" placeholder="Austin, TX" autoComplete="off" value={citySearch} onChange={(e) => onCityInput(e.target.value)} />
                    {cityLoading && <p className="small">Searching</p>}
                    {cityResults.length > 0 && (
                      <ul>
                        {cityResults.map((g, idx) => (
                          <li key={idx}>
                            <button type="button" onClick={() => pickPlace(g)}>
                              {g.fullLabel}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {(locMsg || answers.loc) && (
                    <p className={locMsg?.err ? "red" : "green"} role="status">
                      {locMsg ? locMsg.text : `Using ${answers.loc!.label}.`}
                    </p>
                  )}
                </div>
              ) : (
                <div className={`opts${currentQ.o!.length > 5 ? " two" : ""}`}>
                  {currentQ.o!.map((o) => {
                    const sel = answers[currentQ.k];
                    const many = currentQ.type === "many";
                    const on = many ? ((sel as string[] | undefined) || []).includes(o[0]) : sel === o[0];
                    return (
                      <button
                        key={o[0]}
                        className={many ? "opt many" : "opt"}
                        aria-pressed={on}
                        onClick={() => {
                          setQHint("");
                          if (many) toggleMany(currentQ.k, o[0], currentQ.max);
                          else setAnswer(currentQ.k, o[0] as never);
                        }}
                      >
                        <i aria-hidden="true" />
                        <span>
                          {o[1]}
                          {o[2] && <small>{o[2]}</small>}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {currentQ.k === "role" && ((answers.role as string[] | undefined) || []).includes("other") && (
                <label className="other">
                  What is it?
                  <input type="text" placeholder="Photography, animals, journalism" autoComplete="off" maxLength={60} value={answers.roleOther || ""} onChange={(e) => setAnswer("roleOther", e.target.value)} />
                </label>
              )}

              <div className="cta-row q-nav">
                {qIndex > 0 && (
                  <button className="btn ghost" onClick={goBack}>
                    Back
                  </button>
                )}
                <button className="btn" onClick={goNext} disabled={isAnswerEmpty(currentQ, answers)}>
                  {qIndex === QUESTIONS.length - 1 ? "See my matches" : "Next"}
                </button>
                <span className="small red" role="status">
                  {qHint}
                </span>
              </div>
            </div>
          </div>
        </main>
      )}

      {view === "res" && !computing && results && hasList && (
        <Matches
          key={searchId}
          hs={answers.stage === "hs"}
          place={place}
          field={fieldText(answers)}
          posted={ranked.posted}
          companies={ranked.company}
          projects={remoteOnly(answers) || (found.cold === "done" && !ranked.project.length) ? null : ranked.project}
          postedState={found.posted}
          coldState={found.cold}
          checking={checking}
          coverage={coverage}
          dial={dial}
          pitches={pitches}
          reading={reading}
          errors={pitchError}
          tracker={tracker.items}
          readIds={readIds}
          batch={{
            company: { running: batching.company, left: unread("company", ranked.company).length, size: READ_SIZE.company },
            project: { running: batching.project, left: unread("project", ranked.project).length, size: READ_SIZE.project },
          }}
          reports={reports}
          onOpen={openListing}
          onRead={(kind) => void readMore(kind, ranked[kind])}
          onReview={reviewEmails}
          onRetry={(part) => void runPart(part, answers, wide)}
          onChange={() => go("q", 0)}
          actions={
            <>
              <button className="btn ghost sm" onClick={() => go("q", 0)}>
                Change answers
              </button>
              {everyone.length > 0 && (
                <button className="btn ghost sm" onClick={() => csvDownload(everyone)}>
                  Download list
                </button>
              )}
            </>
          }
          wide={
            <div className="side-pro">
              <h2>{wide ? "Wide search is on" : "Search 10x more"}</h2>
              <p className="small">{wide ? "The companies came from up to 2,000 places." : "Look through up to 2,000 places to email instead of 200."}</p>
              {!wide && (
                <button className="btn sm lime" onClick={() => (tracker.pro ? void searchAgain(true) : go("pro"))}>
                  {tracker.pro ? "Run a wide search" : "See Nest Pro"}
                </button>
              )}
            </div>
          }
        />
      )}

      {view === "track" && !computing && (
        <Tracker
          items={items}
          pro={tracker.pro}
          now={now}
          details={details}
          emailFor={(id) => tracker.items[id]?.listing.contactEmail || pitches[id]?.email || ""}
          onOpen={(t) => openListing(t.listing)}
          onUpdate={updateItem}
          onReply={reply}
          onRemove={(id) =>
            setTracker((t) => {
              const next = { ...t.items };
              delete next[id];
              return { ...t, items: next };
            })
          }
          onPro={() => go("pro")}
          onPractice={(id) => {
            setPracticeId(id);
            go("practice");
          }}
          onMatches={start}
        />
      )}

      {view === "practice" && !computing && <Practice key={practiceId} items={items} startId={practiceId} pro={tracker.pro} onPro={() => go("pro")} />}

      {view === "pro" && !computing && (
        <Pro
          on={tracker.pro}
          onToggle={() => setTracker((t) => ({ ...t, pro: !t.pro }))}
          onWide={() => (allAnswered(answers) ? void searchAgain(true) : start())}
          onTracker={() => go("track")}
          onPractice={() => go("practice")}
        />
      )}

      {view === "res" && !computing && hasList && (
        <footer className="foot">
          <div className="wrap">
            <p>
              Internships come live from Adzuna and employers&apos; own job boards. Pay, remote or in person, and who can apply are read from the
              posting and can be wrong, so check before you apply. Businesses come from OpenStreetMap. Predictions and emails are written by AI and
              can be wrong too, so read them before you send anything. Some distances are estimated.
            </p>
            <div className="foot-row">
              <nav aria-label="Legal">
                <Link href="/privacy">Privacy</Link>
                <Link href="/terms">Terms</Link>
              </nav>
              {status === "authenticated" &&
                (delState === "done" ? (
                  <span role="status">Deleted from our database.</span>
                ) : delState === "confirm" || delState === "working" ? (
                  <span className="cta-row">
                    <button className="btn sm danger" onClick={deleteSavedData} disabled={delState === "working"}>
                      {delState === "working" ? "Deleting" : "Yes, delete it all"}
                    </button>
                    <button className="btn ghost sm" onClick={() => setDelState("idle")} disabled={delState === "working"}>
                      Keep it
                    </button>
                  </span>
                ) : (
                  <button className="link" onClick={() => setDelState("confirm")}>
                    {delState === "err" ? "Delete failed. Try again" : "Delete my saved data"}
                  </button>
                ))}
            </div>
          </div>
        </footer>
      )}

      {openFor && (
        <PitchPanel
          key={openFor.id}
          c={openFor}
          item={tracker.items[openFor.id]}
          pitch={pitches[openFor.id] ?? null}
          loading={Boolean(reading[openFor.id])}
          error={pitchError[openFor.id] ?? ""}
          details={details}
          context={emailContext(answers)}
          queue={queue.includes(openFor.id) ? [queue.indexOf(openFor.id) + 1, queue.length] : null}
          canSend={GMAIL_SEND && (session?.gmailUntil ?? 0) > now}
          onConnect={GMAIL_SEND ? () => connectGmail(openFor.id) : undefined}
          onNext={() => {
            if (!nextInQueue(openFor.id)) setOpenFor(null);
          }}
          inCalifornia={/\bCalifornia\b|,\s*CA\b/.test(`${hsCity} ${answers.loc?.label ?? ""} ${openFor.locationLabel}`)}
          onDetails={(d) => {
            setDetails(d);
            save("details", d);
          }}
          onRetry={() => void readBusiness(openFor).catch(() => {})}
          onSaveDraft={(subject, body) => saveItem(openFor, { subject, body })}
          onSent={(subject, body) => {
            setNow(Date.now());
            saveItem(openFor, { subject, body, status: "sent", sentAt: Date.now() });
          }}
          onClose={() => {
            setOpenFor(null);
            setQueue([]);
          }}
        />
      )}
    </>
  );
}
