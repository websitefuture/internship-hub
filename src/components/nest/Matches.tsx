"use client";

import { useState, type ReactNode } from "react";
import {
  ArrowDown, ArrowUpRight, ArrowUpDown, BriefcaseBusiness, ChevronDown, ChevronRight,
  Compass, LoaderCircle, Mail, LockKeyhole, Store,
} from "lucide-react";
import Dial, { type DialPoint } from "@/components/Dial";
import { isFull, isPreview, type Result } from "@/lib/shortlist";
import type { Ranked } from "@/lib/learning";
import type { Pitch, TrackItem } from "@/lib/types";
import "./results.css";

export const STATUS_LABEL: Record<TrackItem["status"], string> = { draft: "Draft saved", sent: "Waiting for a reply", yes: "Said yes", no: "Said no", none: "No reply" };
export type PartState = "loading" | "done" | "failed";
type LeadKind = "company" | "project";

const PAGE = 8;
const miles = (d: number | null) => (d === null ? "Remote" : `${d < 10 ? Math.max(0.1, d).toFixed(1) : Math.round(d)} mi`);

function payLabel(c: Ranked): string {
  // Adzuna's own guesses are left out: for an intern they are often a full-time engineer's salary.
  // Real figures come as a full year's pay, so they are shown by the hour, the way interns are paid.
  if ((c.salaryMin || c.salaryMax) && !c.salaryIsPredicted) {
    const yearly = (c.salaryMax || c.salaryMin || 0) >= 10_000;
    const [lo, hi] = [c.salaryMin, c.salaryMax].map((n) => (n && (!yearly || n >= 14_000) ? (yearly ? n / 2080 : n).toFixed(2).replace(".00", "") : null));
    if (lo || hi) return `$${lo && hi && lo !== hi ? `${lo} to $${hi}` : lo || hi}${yearly ? "/hr" : ""}`;
  }
  return c.unpaidMentioned ? "Unpaid" : "";
}

interface Props {
  hs: boolean;
  field: string;
  posted: Result[];
  companies: Result[];
  // Null when there is nothing to show: a remote-only search, or a field shops can't use help with.
  projects: Result[] | null;
  postedState: PartState;
  coldState: PartState;
  coverage: boolean;
  // The postings are being read in full to see who can apply.
  checking: boolean;
  dial: DialPoint[];
  pitches: Record<string, Pitch>;
  reading: Record<string, boolean>;
  firstLocked?: string;
  unlock: ReactNode;
  tracker: Record<string, TrackItem>;
  actions: ReactNode;
  wide: ReactNode;
  onOpen: (c: Ranked) => void;
  onRetry: (part: "posted" | "cold") => void;
}

// Each row has one large tap target. Where there is also an application link,
// it sits above the Details target and goes straight to the original posting.
function ResultRow({ c, p, kind }: { c: Result; p: Props; kind: "posted" | LeadKind }) {
  const posted = kind === "posted";
  const title = posted ? c.title : c.company;
  if (isPreview(c)) {
    const first = c.id === p.firstLocked;
    return (
      <li className={first ? "locked-result first-locked" : "locked-result"}>
        <div className="result-copy">
          <h3>{title}</h3>
          <p>{posted ? c.company : c.category || (kind === "company" ? "Company" : "Small business")}</p>
        </div>
        <span className="result-lock"><LockKeyhole size={17} aria-hidden /> Locked</span>
        {first && <div className="result-unlock">{p.unlock}</div>}
      </li>
    );
  }
  const pitch = p.pitches[c.id];
  const status = p.tracker[c.id]?.status;
  const writing = !posted && !pitch && p.reading[c.id];
  const primary = posted ? "Details" : writing ? "Writing" : pitch || status ? "Read email" : "Details";
  const meta = [posted ? c.company : c.category, miles(c.d), posted && payLabel(c)];
  const score = Math.min(100, Math.round(c.s));
  return (
    <li>
      <div className="result-copy">
        <h3>
          <button onClick={() => p.onOpen(c)} aria-label={`${primary} for ${title}`} aria-haspopup="dialog">
            {title}
            {posted && c.url && <ChevronRight aria-hidden size={17} />}
          </button>
        </h3>
        <p>{meta.filter(Boolean).join(" · ")}</p>
        {!posted && c.yesHere > 0 && (
          <p className="green">{c.yesHere === 1 ? "1 student got a yes here" : `${c.yesHere} students got a yes here`}</p>
        )}
        {status && (posted || status !== "draft") ? (
          <p className={status === "yes" ? "green" : ""}>{STATUS_LABEL[status]}</p>
        ) : kind === "project" && pitch ? (
          <p className="result-project">{pitch.project}</p>
        ) : null}
      </div>
      <p className="score" aria-label={`Score ${score} out of 100`}>
        {score}<span>/100</span>
      </p>
      {posted && c.url ? (
        <a className="result-action" href={c.url} target="_blank" rel="noopener noreferrer" aria-label={`Apply for ${title} at ${c.company}`}>
          Apply <ArrowUpRight size={17} aria-hidden />
        </a>
      ) : (
        <span className="result-action" aria-hidden>
          {primary}
          {writing ? <LoaderCircle className="result-spinner" size={16} /> : <ChevronRight size={16} />}
        </span>
      )}
    </li>
  );
}

function More({ shown, total, onMore }: { shown: number; total: number; onMore: () => void }) {
  return shown < total ? (
    <button className="result-more" onClick={onMore}>
      Show more <ChevronDown size={18} aria-hidden />
    </button>
  ) : null;
}

function Waiting({ children }: { children: ReactNode }) {
  return (
    <p className="result-wait" role="status">
      <LoaderCircle className="result-spinner" size={18} aria-hidden /> {children}
    </p>
  );
}

function Posted(p: Props) {
  const [sort, setSort] = useState(0);
  const [shown, setShown] = useState(PAGE);
  const list = p.posted.filter(isFull);
  if (sort === 1) list.sort((a, b) => (a.d ?? 1e9) - (b.d ?? 1e9));
  if (sort === 2) list.sort((a, b) => new Date(b.created ?? 0).getTime() - new Date(a.created ?? 0).getTime());
  const rows: Result[] = [...list, ...p.posted.filter(isPreview)];
  return (
    <section className="result-group" id="internships" aria-labelledby="h-internships" tabIndex={-1}>
      <div className="group-header">
        <h2 id="h-internships"><BriefcaseBusiness aria-hidden />Internships</h2>
        {p.postedState === "done" && list.length > 3 && list.length === rows.length && (
          <label className="result-sort">
            <ArrowUpDown size={16} aria-hidden />
            <select aria-label="Sort internships by" value={sort} onChange={(e) => setSort(Number(e.target.value))}>
              <option value={0}>Top score</option>
              <option value={1}>Closest</option>
              <option value={2}>Newest</option>
            </select>
          </label>
        )}
      </div>
      {p.postedState === "loading" ? (
        <Waiting>Searching for internships</Waiting>
      ) : p.postedState === "failed" ? (
        <p className="result-empty">
          We couldn&apos;t load the listings.{" "}
          <button className="link" onClick={() => p.onRetry("posted")}>
            Try again
          </button>
        </p>
      ) : rows.length === 0 && p.checking ? (
        <Waiting>Checking who can apply</Waiting>
      ) : rows.length === 0 ? (
        <p className="result-empty">
          {!p.coverage ? "Live listings aren’t available in this region yet."
            : p.hs ? `We couldn’t confirm any ${p.field} openings for high schoolers.`
            : `No openings found in ${p.field} for this search.`}
        </p>
      ) : (
        <>
          {p.checking && <Waiting>Checking more postings</Waiting>}
          <ol className="matches">
            {rows.slice(0, shown).map((c) => <ResultRow key={c.id} c={c} p={p} kind="posted" />)}
          </ol>
          <More shown={shown} total={rows.length} onMore={() => setShown(shown + PAGE * 2)} />
        </>
      )}
    </section>
  );
}

function Leads(p: Props & { kind: LeadKind; list: Result[]; title: string; none: string }) {
  const [shown, setShown] = useState(PAGE);
  const list = p.list.slice(0, shown);
  const id = p.kind === "company" ? "companies" : "small-businesses";
  const Icon = p.kind === "company" ? Mail : Store;
  return (
    <section className="result-group" id={id} aria-labelledby={`h-${id}`} tabIndex={-1}>
      <div className="group-header">
        <h2 id={`h-${id}`}><Icon aria-hidden />{p.title}</h2>
      </div>
      {p.coldState === "loading" ? (
        <Waiting>Looking for companies</Waiting>
      ) : p.coldState === "failed" ? (
        <p className="result-empty">
          We couldn&apos;t load the business directory.{" "}
          <button className="link" onClick={() => p.onRetry("cold")}>
            Try again
          </button>
        </p>
      ) : !list.length ? (
        <p className="result-empty">{p.none}</p>
      ) : (
        <>
          <ol className="matches">
            {list.map((c) => <ResultRow key={c.id} c={c} p={p} kind={p.kind} />)}
          </ol>
          <More shown={shown} total={p.list.length} onMore={() => setShown(shown + PAGE * 2)} />
        </>
      )}
    </section>
  );
}

// Everything the nine answers turned up, best kind of result first: posted internships, then
// companies in the field to email, then local businesses that might want one small project.
export function Matches(p: Props) {
  const count = (state: PartState, n: number) => state === "loading" ? "…" : state === "failed" ? "?" : String(n);
  // Companies and project ideas share a search. Only show the second group when it exists.
  const projects = p.coldState === "done" && p.projects?.length ? p.projects : null;
  const jumps = [
    ["internships", "Internships", count(p.checking && !p.posted.length ? "loading" : p.postedState, p.posted.length)],
    ["companies", "Companies", count(p.coldState, p.companies.length)],
  ];
  if (projects) jumps.push(["small-businesses", "Projects", String(projects.length)]);
  return (
    <main className="wrap app results">
      <header className="app-head">
        <h1>Your matches</h1>
        <div className="cta-row">{p.actions}</div>
      </header>
      <div className="results-layout">
        <nav className="result-jumps" aria-label="Jump to results">
          {jumps.map(([id, label, n]) => (
            <a key={id} href={`#${id}`} onClick={(e) => {
              // Keep jumps out of the questionnaire’s browser history.
              e.preventDefault();
              const group = document.getElementById(id);
              group?.focus({ preventScroll: true });
              group?.scrollIntoView();
            }}>
              {label} <b>{n}</b><ArrowDown size={15} aria-hidden />
            </a>
          ))}
        </nav>
        <div className="result-groups">
          <Posted {...p} />
          <Leads
            {...p}
            kind="company"
            list={p.companies}
            title="Companies to email"
            none={`No companies in ${p.field} within your search area.`}
          />
          {projects && (
            <Leads
              {...p}
              kind="project"
              list={projects}
              title="Small businesses to pitch"
              none="No projects in your search area."
            />
          )}
        </div>
        <aside className="result-tools">
          {p.dial.some((point) => point.d !== null) && (
            <div className="result-map">
              <h2><Compass size={21} aria-hidden />Around you</h2>
              <Dial list={p.dial} size={260} />
            </div>
          )}
          {p.wide}
        </aside>
      </div>
    </main>
  );
}
