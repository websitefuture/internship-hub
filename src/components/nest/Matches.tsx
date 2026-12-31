"use client";

import { useState, type ReactNode } from "react";
import {
  ArrowDown, ArrowUpRight, ArrowUpDown, BriefcaseBusiness, ChevronDown, ChevronRight,
  Compass, LoaderCircle, Mail, PenLine, Store,
} from "lucide-react";
import Dial, { type DialPoint } from "@/components/Dial";
import type { Ranked } from "@/lib/learning";
import type { Pitch, TrackItem } from "@/lib/types";
import "./results.css";

export const STATUS_LABEL: Record<TrackItem["status"], string> = { draft: "Draft saved", sent: "Waiting for a reply", yes: "Said yes", no: "Said no", none: "No reply" };
export type PartState = "loading" | "done" | "failed";
export type LeadKind = "company" | "project";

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
  posted: Ranked[];
  companies: Ranked[];
  // Null when there is nothing to show: a remote-only search, or a field shops can't use help with.
  projects: Ranked[] | null;
  postedState: PartState;
  coldState: PartState;
  coverage: boolean;
  // The postings are being read in full to see who can apply.
  checking: boolean;
  dial: DialPoint[];
  pitches: Record<string, Pitch>;
  reading: Record<string, boolean>;
  errors: Record<string, string>;
  tracker: Record<string, TrackItem>;
  // The businesses the AI has read so far.
  readIds: string[];
  batch: Record<LeadKind, { running: boolean; left: number; size: number }>;
  actions: ReactNode;
  wide: ReactNode;
  onOpen: (c: Ranked) => void;
  onRead: (kind: LeadKind) => void;
  onReview: (kind: LeadKind) => void;
  onRetry: (part: "posted" | "cold") => void;
}

// Each row has one large tap target. Where there is also an application link,
// it sits above the Details target and goes straight to the original posting.
function ResultRow({ c, p, kind }: { c: Ranked; p: Props; kind: "posted" | LeadKind }) {
  const posted = kind === "posted";
  const title = posted ? c.title : c.company;
  const pitch = p.pitches[c.id];
  const status = p.tracker[c.id]?.status;
  const writing = !posted && !pitch && p.reading[c.id];
  const primary = posted ? "Details" : writing ? "Writing" : pitch || status ? "Read email" : "Write email";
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
  const list = [...p.posted];
  if (sort === 1) list.sort((a, b) => (a.d ?? 1e9) - (b.d ?? 1e9));
  if (sort === 2) list.sort((a, b) => new Date(b.created ?? 0).getTime() - new Date(a.created ?? 0).getTime());
  return (
    <section className="result-group" id="internships" aria-labelledby="h-internships" tabIndex={-1}>
      <div className="group-header">
        <h2 id="h-internships"><BriefcaseBusiness aria-hidden />Internships</h2>
        {p.postedState === "done" && list.length > 3 && (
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
      ) : list.length === 0 && p.checking ? (
        <Waiting>Checking who can apply</Waiting>
      ) : list.length === 0 ? (
        <p className="result-empty">
          {!p.coverage ? "Live listings aren’t available in this region yet."
            : p.hs ? `We couldn’t confirm any ${p.field} openings for high schoolers.`
            : `No openings found in ${p.field} for this search.`}
        </p>
      ) : (
        <>
          {p.checking && <Waiting>Checking more postings</Waiting>}
          <ol className="matches">
            {list.slice(0, shown).map((c) => <ResultRow key={c.id} c={c} p={p} kind="posted" />)}
          </ol>
          <More shown={shown} total={list.length} onMore={() => setShown(shown + PAGE * 2)} />
        </>
      )}
    </section>
  );
}

function Leads(p: Props & { kind: LeadKind; list: Ranked[]; title: string; none: string }) {
  const [shown, setShown] = useState(p.kind === "company" ? PAGE : PAGE / 2);
  const { running, left, size } = p.batch[p.kind];
  // Everything the AI has read is always on screen, and what is on screen runs by score.
  const read = p.list.filter((c) => p.readIds.includes(c.id) && p.pitches[c.id]?.fit !== "long");
  const visible = Math.max(shown, read.length);
  const list = [...read, ...p.list.filter((c) => !read.includes(c))].slice(0, visible).sort((a, b) => Number(b.yesHere > 0) - Number(a.yesHere > 0) || b.s - a.s);
  const ready = read.filter((c) => p.pitches[c.id] && p.pitches[c.id].fit !== "long" && (p.tracker[c.id]?.status ?? "draft") === "draft").length;
  const error = running ? "" : (p.list.map((c) => p.errors[c.id]).find(Boolean) ?? "");
  const id = p.kind === "company" ? "companies" : "small-businesses";
  const Icon = p.kind === "company" ? Mail : Store;
  const nextBatch = Math.min(size, left);
  return (
    <section className="result-group" id={id} aria-labelledby={`h-${id}`} tabIndex={-1}>
      <div className="group-header">
        <h2 id={`h-${id}`}><Icon aria-hidden />{p.title}</h2>
        {p.coldState === "done" && list.length > 0 && (ready > 0 || running || left > 0) && (
          <div className="draft-actions">
            {ready > 0 && (
              <button className="btn sm" onClick={() => p.onReview(p.kind)} aria-haspopup="dialog">
                Review {ready} {ready === 1 ? "email" : "emails"}
              </button>
            )}
            {(left > 0 || running) && (
              <button className="btn sm ghost" disabled={running} onClick={() => p.onRead(p.kind)}>
                {running ? (
                  <><LoaderCircle className="result-spinner" aria-hidden size={16} /> Writing</>
                ) : (
                  <><PenLine size={16} aria-hidden /> Write {nextBatch} {read.length ? "more" : nextBatch === 1 ? "email" : "emails"}</>
                )}
              </button>
            )}
          </div>
        )}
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
          {error && <p className="result-empty" role="status">{error}</p>}
          <ol className="matches">
            {list.map((c) => <ResultRow key={c.id} c={c} p={p} kind={p.kind} />)}
          </ol>
          <More shown={visible} total={p.list.length} onMore={() => setShown(visible + PAGE * 2)} />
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
