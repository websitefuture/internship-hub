"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { signIn, signOut, useSession } from "next-auth/react";
import type { DialPoint } from "@/components/Dial";
import { ArrowRight, Download, SlidersHorizontal } from "lucide-react";
import { Pin } from "@/components/nest/Brand";
import { Header, type View } from "@/components/nest/Header";
import "./nest/workspace.css";
import { Landing } from "@/components/nest/Landing";
import { Matches, type PartState } from "@/components/nest/Matches";
import { PitchPanel } from "@/components/nest/PitchPanel";
import { Practice } from "@/components/nest/Practice";
import { Pro, Limit, UnlockOffer } from "@/components/nest/Pro";
import { Questions } from "@/components/nest/Questions";
import "./nest/questions.css";
import { followUpDue, Tracker } from "@/components/nest/Tracker";
import { aiErrorText, fetchPitch, forgetReplies, reportReply } from "@/lib/clientApi";
import { NO_DETAILS, type Details, type EmailContext } from "@/lib/email";
import { GMAIL_SCOPE, GMAIL_SEND } from "@/lib/flags";
import { bearing } from "@/lib/geo";
import { trackActivity } from "@/components/ViewTracker";
import { currentPlan, remaining, resetDate, type Allowance, type Plan } from "@/lib/plan";
import { applyPlan, clearGuestPlan, guestPlan } from "@/lib/planClient";
import { isFull, isPreview, visibleRows, type Result } from "@/lib/shortlist";
import type { Ranked } from "@/lib/learning";
import { QUESTIONS } from "@/lib/questions";
import { radiusMilesForAnswers, SCAN_FREE, SCAN_PRO, searchOsmFromBrowser, slimElements, type OverpassElement } from "@/lib/overpass";
import { load, save } from "@/lib/storage";
import type { Answers, LocationAnswer, Pitch, Question, ReplyResult, RoleKey, ScoredListing, TrackItem, UserProfile } from "@/lib/types";

type TrackerState = { items: Record<string, TrackItem>; pro?: boolean };
const EMPTY_TRACKER: TrackerState = { items: {} };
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
const current = (list: Result[] | null | undefined): list is Result[] => Array.isArray(list) && list.every(c => c.kind);

const GUEST: UserProfile = { name: "Guest", email: "" };

function csvDownload(res: ScoredListing[]) {
  const rows: (string | number)[][] = [["Rank", "Kind", "Title", "Company", "Miles", "Location", "Score", "Link"]];
  res.forEach((c, i) => {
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
  const [requestedView, setView] = useState<View>("landing");
  const [user, setUser] = useState<UserProfile | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [qIndex, setQIndex] = useState(0);
  const [qHint, setQHint] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);
  const [coverage, setCoverage] = useState(true);
  // The two halves of a search run side by side and arrive on their own.
  const [found, setFound] = useState<Found>(DONE);
  const placeRef = useRef<{ town?: string; countryCode?: string }>({});
  const [checking, setChecking] = useState(false);
  const [searchId, setSearchId] = useState(0);
  const searchRef = useRef(0);
  const partsRef = useRef<Record<"posted" | "cold", Result[] | null>>({ posted: null, cold: null });
  const searchUsageId = useRef("");
  const sessionGeneration = useRef(0);
  const starting = useRef(false);
  const [plan, setPlan] = useState<Plan>(() => currentPlan());
  const [planError, setPlanError] = useState("");
  const [switching, setSwitching] = useState(false);
  const [retryOpen, setRetryOpen] = useState(0);
  const [expandError, setExpandError] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, Ranked>>({});
  const [hsCity, setHsCity] = useState("");
  const [openFor, setOpenFor] = useState<ScoredListing | null>(null);
  // Whether the list on screen came from a Nest Pro wide search.
  const [wide, setWide] = useState(false);
  const [pitches, setPitches] = useState<Record<string, Pitch>>({});
  const [reading, setReading] = useState<Record<string, boolean>>({});
  const [pitchError, setPitchError] = useState<Record<string, string>>({});
  const pendingPitches = useRef(new Set<string>());
  const [tracker, setTracker] = useState<TrackerState>(EMPTY_TRACKER);
  const [details, setDetails] = useState<Details>(NO_DETAILS);
  // Set on the way back from connecting Gmail, to return to the email being approved.
  const [reopen, setReopen] = useState("");
  const [practiceId, setPracticeId] = useState("");
  const [now, setNow] = useState(0);
  const [computing, setComputing] = useState(false);
  const hasList = Boolean(results && user?.lat !== undefined);
  // History can still contain a previous session's steps after the visitor clears their data.
  const unavailable = (requestedView === "res" && !hasList && !computing) || (requestedView === "q" && !user);
  const view = unavailable ? "landing" : requestedView;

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
    window.history.pushState({ view: nextView, qIndex: nextQIndex }, "");
  }

  useEffect(() => {
    window.history.replaceState({ view: "landing", qIndex: 0 }, "");
    const onPop = (e: PopStateEvent) => {
      // Restore the existing entry directly. The next deliberate navigation still needs its own entry.
      const s = e.state as { view?: View; qIndex?: number } | null;
      setView(s?.view ?? "landing");
      setQIndex(s?.qIndex ?? 0);
      setQHint("");
      setOpenFor(null);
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
        .then((data: { answers?: Answers | null; results?: Result[] | null; tracker?: TrackerState | null; plan?: Plan | null }) => {
          if (authHandledRef.current !== sessionEmail) return;
          syncUser(data.answers?.loc);
          setPlan(currentPlan(data.plan));
          if (!data.plan && (data.tracker?.pro || guestPlan().pro || load<TrackerState>("tracker")?.pro)) {
            void applyPlan(true, { action: "pro", on: true }).then(({ plan }) => setPlan(plan)).catch(() => setPlanError("Couldn’t restore Nest Pro. Try unlocking again."));
          }
          // Pitches written before signing in on this browser are kept, and the newer copy of
          // each business wins.
          if (data.tracker?.items) {
            const remote = data.tracker;
            setTracker((local) => {
              const items = { ...remote.items };
              for (const [id, t] of Object.entries(local.items)) if (!items[id] || items[id].updatedAt < t.updatedAt) items[id] = t;
              return { items };
            });
          }
          // Work done as a guest is not lost by signing in: with nothing saved on the account yet,
          // this browser's answers and list carry over.
          if (!data.answers) {
            data.answers = load<Answers>("answers");
            data.results = load<Result[]>("results");
            syncUser(data.answers?.loc);
          }
          if (data.answers) setAnswers(data.answers);
          // Restore straight to the shortlist instead of making a returning user click
          // through all nine questions again just to see the answers they already gave.
          if (current(data.results) && data.answers?.loc) {
            setResults(data.results);
            partsRef.current = { posted: data.results.filter((c) => c.kind === "posted"), cold: data.results.filter((c) => c.kind !== "posted") };
            setCoverage(true);
            if (data.answers?.loc) setHsCity(data.answers.loc.label);
            // The only navigation left here: a returning account goes to the shortlist it
            // already has rather than answering all nine questions again.
            go("res");
          } else if (data.answers && allAnswered(data.answers) && data.answers.loc) {
            // Resuming is free. Start a search only on explicit submission.
            if (justSignedIn || viewRef.current === "q") go("q", QUESTIONS.length - 1);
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
        const r = load<Result[]>("results");
        if (current(r) && a?.loc) {
          setResults(r);
          partsRef.current = { posted: r.filter((c) => c.kind === "posted"), cold: r.filter((c) => c.kind !== "posted") };
          setCoverage(true);
          setHsCity(a.loc.label);
          go("res");
        } else if (r?.length && a?.loc && p && allAnswered(a)) {
          go("q", QUESTIONS.length - 1);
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
      searchRef.current++;
      sessionGeneration.current++;
      await forgetReplies();
      setPlan(currentPlan());
      clearGuestPlan();
      setExpanded({});
      setTracker(EMPTY_TRACKER);
      save("tracker", null);
      setDelState("done");
    } catch {
      setDelState("err");
    }
  }

  async function handleSignOut() {
    sessionGeneration.current++;
    if (status === "authenticated") await signOut({ redirect: false });
    // For a guest this button is "Clear my data", which includes the replies they reported.
    else {
      clearGuestPlan();
      await forgetReplies().catch(() => {});
    }
    setPlan(guestPlan());
    setExpanded({});
    setOpenFor(null);
    setPlanError("");
    setUser(null);
    setAnswers({});
    setResults(null);
    setPitches({});
    setTracker(EMPTY_TRACKER);
    setDetails(NO_DETAILS);
    searchRef.current++;
    setComputing(false);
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
      if (t?.pro && !load<Plan>("usage")) save("usage", { ...currentPlan(), pro: true });
      setPlan(guestPlan());
      if (t?.items) setTracker((cur) => ({ items: { ...t.items, ...cur.items } }));
      setDetails({ ...NO_DETAILS, ...(load<Details>("details") ?? {}) });
      setPitches((cur) => ({ ...(load<Record<string, Pitch>>("pitches") ?? {}), ...cur }));
      restoredRef.current = true;
    });
  }, []);
  useEffect(() => {
    if (!restoredRef.current) return;
    save("tracker", tracker);
    if (status !== "authenticated" || !Object.keys(tracker.items).length) return;
    const t = setTimeout(() => {
      fetch("/api/user-data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tracker }) }).catch(() => {});
    }, 1200);
    return () => clearTimeout(t);
  }, [tracker, status]);
  useEffect(() => {
    if (restoredRef.current) save("pitches", pitches);
  }, [pitches]);


  const signedIn = status === "authenticated";
  useEffect(() => {
    const refresh = () => setPlan(p => signedIn ? currentPlan(p) : guestPlan());
    const interval = setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [signedIn]);

  // Free search responses contain sealed previews. Only expand them after activation.
  useEffect(() => {
    if (!plan.pro || !results) return;
    const pending = results.filter(isPreview).filter(r => r.sealed && !expanded[r.id]);
    if (!pending.length) return;
    const controller = new AbortController();
    fetch("/api/shortlist", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pro: true, sealed: pending.map(r => r.sealed) }),
      signal: controller.signal,
    }).then(async response => {
      if (!response.ok) throw new Error("Unavailable");
      const { rows } = await response.json() as { rows: Ranked[] };
      if (controller.signal.aborted) return;
      setExpanded(prev => ({ ...prev, ...Object.fromEntries(pending.map((c, i) => [c.id, rows[i]])) }));
      setExpandError(false);
    }).catch(() => {
      if (!controller.signal.aborted) setExpandError(true);
    });
    return () => controller.abort();
  }, [results, plan.pro, expanded, retryOpen]);

  async function togglePro() {
    if (switching || status === "loading") return;
    setSwitching(true);
    setPlanError("");
    if (!plan.pro) trackActivity("unlock_clicked");
    try {
      const result = await applyPlan(signedIn, { action: "pro", on: !plan.pro });
      setPlan(result.plan);
      if (!result.plan.pro) setExpanded({});
    } catch {
      setPlanError("Couldn’t save your plan. Please try again.");
    } finally {
      setSwitching(false);
    }
  }

  async function reserve(kind: Allowance) {
    setPlanError("");
    try {
      const id = crypto.randomUUID();
      const result = await applyPlan(signedIn, { action: "reserve", kind, id });
      setPlan(result.plan);
      return result.allowed ? { id, pro: result.plan.pro } : null;
    } catch {
      setPlanError("Couldn’t check your monthly allowance. Try again.");
      return null;
    }
  }

  async function settle(kind: Allowance, ticket: { id: string; pro: boolean }, success: boolean) {
    if (ticket.pro) return;
    const generation = sessionGeneration.current;
    const op = { action: success ? "finish" as const : "release" as const, kind, id: ticket.id };
    try {
      const result = await applyPlan(signedIn, op).catch(() => applyPlan(signedIn, op));
      if (sessionGeneration.current === generation) setPlan(result.plan);
    } catch {
      if (sessionGeneration.current !== generation) return;
      setPlanError("Couldn’t sync your allowance. Reload to check it.");
    }
  }

  async function writePitch(c: ScoredListing) {
    if (!c.coldOutreach || pendingPitches.current.has(c.id) || pitches[c.id]) return;
    const generation = sessionGeneration.current;
    const run = searchRef.current;
    pendingPitches.current.add(c.id);
    setReading(r => ({ ...r, [c.id]: true }));
    setPitchError(e => ({ ...e, [c.id]: "" }));
    const ticket = await reserve("pitch");
    let success = false;
    try {
      if (!ticket || run !== searchRef.current) return;
      const interests = c.kind === "company" ? perRole(answers, FIELD, x => x) : perRole(answers, HELP, x => `help with ${x}`).slice(0, 2);
      const pitch = await fetchPitch(c, interests, answers.stage !== "hs", ticket.id);
      if (!pitch) throw new Error("No pitch");
      if (run !== searchRef.current) return;
      success = true;
      setPitches(p => ({ ...p, [c.id]: pitch }));
      trackActivity("pitch_made");
    } catch (e) {
      if (run === searchRef.current) setPitchError(x => ({ ...x, [c.id]: aiErrorText(e) }));
    } finally {
      if (ticket && sessionGeneration.current === generation) await settle("pitch", ticket, success);
      pendingPitches.current.delete(c.id);
      setReading(r => ({ ...r, [c.id]: false }));
    }
  }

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
      void reportReply(c, r).catch(() => {});
    }
  }
  function connectGmail(id: string) {
    void signIn("google", { callbackUrl: `/?gmail=${encodeURIComponent(id)}` }, { scope: `openid email profile ${GMAIL_SCOPE}`, include_granted_scopes: "true", prompt: "consent" });
  }

  function openListing(c: ScoredListing) {
    setOpenFor(c);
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

  // Start both sources together, but reserve just once for the complete search.
  async function searchAgain() {
    if (starting.current || !answers.loc || status === "loading") return;
    const generation = sessionGeneration.current;
    const a = answers;
    const finalUser = { ...(user ?? GUEST), lat: answers.loc.lat, lng: answers.loc.lng };
    starting.current = true;
    setComputing(true);
    const ticket = await reserve("search");
    starting.current = false;
    if (generation !== sessionGeneration.current) return;
    if (!ticket) {
      setComputing(false);
      return;
    }
    const { pro } = ticket;
    searchUsageId.current = ticket.id;
    const id = ++searchRef.current;
    partsRef.current = { posted: null, cold: null };
    placeRef.current = {};
    setSearchId(id);
    setUser(finalUser);
    setResults(null);
    setFound({ posted: "loading", cold: "loading" });
    setExpanded({});
    setExpandError(false);
    setPitches({});
    setPitchError({});
    setReading({});
    setWide(pro);
    setChecking(false);
    save("pitches", null);
    save("results", null);
    if (status !== "authenticated") {
      save("profile", GUEST);
      save("answers", forStorage(a));
    }
    const posted = runPart("posted", a, pro, id);
    const cold = runPart("cold", a, pro, id, posted);
    const completed = (await Promise.all([posted, cold])).some(Boolean);
    if (generation !== sessionGeneration.current) return;
    if (completed) trackActivity("search_finished");
    await settle("search", ticket, completed);
  }

  async function runPart(part: "posted" | "cold", a: Answers, pro: boolean, id = searchRef.current, postings?: Promise<boolean | undefined>) {
    const loc = a.loc!;
    setFound((f) => ({ ...f, [part]: "loading" }));
    let list: Result[] = [];
    let failed = false;
    let unread = 0;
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
        // How many free places remain is known when postings arrive. The slow
        // map lookup has already been running in parallel.
        if (!pro) await postings;
      }
      if (id !== searchRef.current) return;
      const res = await fetch("/api/search-live", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: a, loc, osm, pro, cold: part === "cold", postedCount: partsRef.current.posted?.length, usageId: searchUsageId.current }),
      });
      const data = (await res.json()) as { results?: Result[]; error?: string; coverage?: boolean; hsCity?: string; town?: string; countryCode?: string; unread?: number };
      if (id !== searchRef.current) return;
      list = data.results ?? [];
      unread = data.unread ?? 0;
      // An empty list because the search could not run is a different thing from an empty list
      // because nowhere matched, and each says so on the page.
      failed = !res.ok || !Array.isArray(data.results) || (Boolean(data.error) && !list.length);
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
    // schooler the rest are read in full, and the ones that say yes join the list.
    if (part === "posted" && unread && a.stage === "hs") void checkPostings(a, id, unread, pro);
    if (all.length || !failed) keepResults(a);
    return !failed;
  }

  async function checkPostings(a: Answers, id: number, unread: number, pro: boolean) {
    setChecking(true);
    try {
      let left = unread;
      // About ten postings a round.
      for (let round = 0; round < 7 && left > 0; round++) {
        const res = await fetch("/api/search-live", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: a, loc: { ...a.loc, ...placeRef.current }, read: true, pro, usageId: searchUsageId.current }),
        });
        const data = (await res.json()) as { results?: Result[]; error?: string; unread?: number };
        if (id !== searchRef.current) return;
        if (data.error || !data.results) break;
        partsRef.current.posted = data.results;
        setResults([...data.results, ...(partsRef.current.cold ?? [])]);
        const now = data.unread ?? 0;
        if (now >= left) break;
        left = now;
      }
      keepResults(a);
    } catch {
      // What is on screen already says high schoolers can apply, so it stands.
    } finally {
      if (id === searchRef.current) setChecking(false);
    }
  }

  // Saved once both halves are in, so a reload never restores half a list.
  function keepResults(a: Answers) {
    const { posted, cold } = partsRef.current;
    if (!posted || !cold) return;
    const all = [...posted, ...cold];
    if (status === "authenticated") {
      fetch("/api/user-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: forStorage(a), results: all }),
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

    await searchAgain();
  }

  function goBack() {
    if (qIndex > 0) {
      setQHint("");
      go("q", qIndex - 1);
    }
  }

  const ranked = useMemo(() => {
    const rows = (results ?? []).map(c => plan.pro && isPreview(c) ? expanded[c.id] ?? c : c);
    return visibleRows(rows, plan.pro, answers.stage === "hs", remoteOnly(answers));
  }, [results, answers, expanded, plan.pro]);
  const everyone = useMemo(() => ranked.filter(isFull), [ranked]);
  const firstLocked = ranked.find(isPreview);
  const lockControl = !plan.pro
    ? <UnlockOffer disabled={switching || status === "loading"} onClick={togglePro} />
    : expandError
      ? <button className="btn sm ghost" onClick={() => { setRetryOpen(n => n + 1); setExpandError(false); }}>Retry unlocking</button>
      : <span role="status">Opening results…</span>;
  const limit = (kind: Allowance) => !plan.pro && remaining(plan, kind) === 0
    ? <Limit kind={kind} month={plan.month}>{lockControl}</Limit>
    : null;
  const items = Object.values(tracker.items);
  const due = items.filter((t) => followUpDue(t, now)).length;

  const dial: DialPoint[] = useMemo(() => {
    if (user?.lat === undefined || user.lng === undefined) return [];
    const lim = radiusMilesForAnswers(answers.max);
    return everyone.slice(0, 200).map((c) => ({
      label: c.coldOutreach ? c.company : c.title,
      d: c.d,
      b: c.lat === null || c.lng === null ? 0 : bearing(user.lat!, user.lng!, c.lat, c.lng),
      lim,
      kind: c.kind,
    }));
  }, [everyone, user, answers]);

  const inApp = hasList || items.length > 0;
  const start = () => go(hasList ? "res" : user ? "q" : "auth", firstUnanswered(answers));

  return (
    <>
      <Header key={view} view={view} inApp={inApp} signedIn={status === "authenticated"} guest={Boolean(user)}
        due={due} go={go} start={start} signOut={handleSignOut} />

      {planError && !openFor && <p className="wrap plan-error" role="alert">{planError}</p>}
      {view === "landing" && !computing && <Landing onStart={start} returning={hasList} onPro={() => go("pro")} />}

      {view === "auth" && !computing && (
        <main className="wrap app auth">
          <Pin size={66} />
          <h1>Let’s get started</h1>
          <p>Sign in to keep your list across devices, or stay on this browser as a guest.</p>
          <div className="auth-actions">
            <button className="gbtn" onClick={() => signIn("google", { callbackUrl: "/?signedin=1" })}>
              <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#4285F4" d="M45 24c0-1.6-.1-2.7-.4-4H24v8h12c-.2 2-1.5 5-4.4 7l6.7 5.2C42.2 36.3 45 30.7 45 24z" />
                <path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-6.9-5.4C29.7 36.6 27.1 37.4 24 37.4c-5.7 0-10.6-3.8-12.3-9.1l-7.1 5.5C8.1 41.3 15.4 46 24 46z" />
                <path fill="#FBBC05" d="M11.7 28.3c-.5-1.4-.7-2.8-.7-4.3s.3-2.9.7-4.3l-7.1-5.5C3 17.1 2 20.4 2 24s1 6.9 2.6 9.8l7.1-5.5z" />
                <path fill="#EA4335" d="M24 10.6c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.9 4 29.9 2 24 2 15.4 2 8.1 6.7 4.6 14.2l7.1 5.5C13.4 14.4 18.3 10.6 24 10.6z" />
              </svg>
              Continue with Google
            </button>
            <button className="btn" onClick={user ? start : createProfile}>
              Continue as a guest <ArrowRight size={20} aria-hidden="true" />
            </button>
          </div>
          <p className="small">
            By continuing you agree to our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>. You need to be at
            least 13. If you&apos;re under 18, check with a parent or guardian before signing in, sharing your location, or emailing a business.
          </p>
        </main>
      )}

      {computing && (
        <main className="wrap app searching" aria-live="polite">
          <Pin size={52} />
          <h1>Finding internships near you</h1>
          <div className="scan">
            <i />
          </div>
        </main>
      )}

      {view === "q" && !computing && (
        <Questions
          index={qIndex}
          limit={limit("search")}
          answers={answers}
          disabled={isAnswerEmpty(currentQ, answers)}
          hint={qHint}
          onBack={goBack}
          onNext={goNext}
          onLocation={(loc) => setAnswer("loc", loc)}
          onOther={(value) => setAnswer("roleOther", value)}
          onPick={(key) => {
            setQHint("");
            if (currentQ.type === "many") toggleMany(currentQ.k, key, currentQ.max);
            else setAnswer(currentQ.k, key as never);
          }}
        />
      )}

      {view === "res" && !computing && results && hasList && (
        <Matches
          key={searchId}
          hs={answers.stage === "hs"}
          field={fieldText(answers)}
          posted={ranked.filter(c => c.kind === "posted")}
          companies={ranked.filter(c => c.kind === "company")}
          projects={remoteOnly(answers) ? null : ranked.filter(c => c.kind === "project")}
          firstLocked={firstLocked?.id}
          unlock={lockControl}
          postedState={found.posted}
          coldState={found.cold}
          checking={checking}
          coverage={coverage}
          dial={dial}
          pitches={pitches}
          reading={reading}
          tracker={tracker.items}
          onOpen={openListing}
          onRetry={part => {
            if (found.posted === "failed" && found.cold === "failed") void searchAgain();
            else void runPart(part, answers, wide);
          }}
          actions={
            <>
              <button className="btn ghost sm" aria-label="Change answers" title="Change answers" onClick={() => go("q", 0)}>
                <SlidersHorizontal size={17} aria-hidden="true" /> <span>Change answers</span>
              </button>
              {everyone.length > 0 && (
                <button className="btn ghost sm" aria-label="Download list" title="Download list" onClick={() => csvDownload(everyone)}>
                  <Download size={17} aria-hidden="true" /> <span>Download list</span>
                </button>
              )}
            </>
          }
          wide={
            <div className="side-pro">
              {plan.pro ? (
                <>
                  <h2>{wide ? "Wide search is on" : "Nest Pro is active"}</h2>
                  {!wide && <button className="btn sm lime" onClick={() => void searchAgain()}>Run a wide search</button>}
                </>
              ) : (
                <>
                  <h2>Free this month</h2>
                  <div className="usage-summary">
                    <span>Searches left <b>{remaining(plan, "search")}</b></span>
                    <span>AI pitches left <b>{remaining(plan, "pitch")}</b></span>
                  </div>
                  {(!remaining(plan, "search") || !remaining(plan, "pitch")) && <p>Resets {resetDate(plan.month)} at midnight UTC.</p>}
                  {!firstLocked && (!remaining(plan, "search") || !remaining(plan, "pitch"))
                    ? lockControl
                    : <button className="link" onClick={() => go("pro")}>Compare plans</button>}
                </>
              )}
            </div>
          }
        />
      )}

      {view === "track" && !computing && (
        <Tracker
          items={items}
          pro={plan.pro}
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

      {view === "practice" && !computing && <Practice key={practiceId} items={items} startId={practiceId} pro={plan.pro} onPro={() => go("pro")} />}

      {view === "pro" && !computing && (
        <Pro
          on={plan.pro}
          disabled={switching || status === "loading"}
          onToggle={togglePro}
          onWide={() => (allAnswered(answers) ? void searchAgain() : start())}
          onTracker={() => go("track")}
          onPractice={() => go("practice")}
        />
      )}

      {view === "res" && !computing && hasList && (
        <footer className="foot">
          <div className="wrap">
            <p>
              Internships from Adzuna and employers&apos; own sites. Businesses from OpenStreetMap. Check any AI draft before sending.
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

      {openFor && (view === "track" || tracker.items[openFor.id] || everyone.some(c => c.id === openFor.id)) && (
        <PitchPanel
          key={openFor.id}
          c={openFor}
          item={tracker.items[openFor.id]}
          pitch={pitches[openFor.id] ?? null}
          loading={Boolean(reading[openFor.id])}
          error={pitchError[openFor.id] || planError}
          limit={limit("pitch")}
          details={details}
          context={emailContext(answers)}
          canSend={GMAIL_SEND && (session?.gmailUntil ?? 0) > now}
          onConnect={GMAIL_SEND ? () => connectGmail(openFor.id) : undefined}
          inCalifornia={/\bCalifornia\b|,\s*CA\b/.test(`${hsCity} ${answers.loc?.label ?? ""} ${openFor.locationLabel}`)}
          onDetails={(d) => {
            setDetails(d);
            save("details", d);
          }}
          onWrite={() => void writePitch(openFor)}
          onSaveDraft={(subject, body) => saveItem(openFor, { subject, body })}
          onSent={(subject, body) => {
            setNow(Date.now());
            saveItem(openFor, { subject, body, status: "sent", sentAt: Date.now() });
          }}
          onClose={() => setOpenFor(null)}
        />
      )}
    </>
  );
}
