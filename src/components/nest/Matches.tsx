"use client";

import { useState, type ReactNode } from "react";
import Dial, { type DialPoint } from "@/components/Dial";
import type { Ranked } from "@/lib/learning";
import type { Pitch, TrackItem } from "@/lib/types";
import { FIT_LABEL } from "./PitchPanel";

export const STATUS_LABEL: Record<TrackItem["status"], string> = { draft: "Draft saved", sent: "Waiting for a reply", yes: "Said yes", no: "Said no", none: "No reply" };
export const OPEN_LABEL = { hs: "Open to high schoolers", any: "No college requirement found", unknown: "Check who can apply", adult: "You must be 18 or older", college: "Asks for college students" } as const;
export type PartState = "loading" | "done" | "failed";
export type LeadKind = "company" | "project";

const PAGE = 8;
const FIT_ORDER = { good: 0, possible: 1, long: 2 } as const;
const miles = (d: number | null) => (d === null ? "Remote" : `${d < 10 ? Math.max(0.1, d).toFixed(1) : Math.round(d)} mi`);

function payLabel(c: Ranked): string {
  // Adzuna's own guesses are left out: for an intern they are often a full-time engineer's salary.
  // Real figures come as a full year's pay, so they are shown by the hour, the way interns are paid.
  if ((c.salaryMin || c.salaryMax) && !c.salaryIsPredicted) {
    const yearly = (c.salaryMax || c.salaryMin || 0) >= 10_000;
    const [lo, hi] = [c.salaryMin, c.salaryMax].map((n) => (n && (!yearly || n >= 14_000) ? (yearly ? n / 2080 : n).toFixed(2).replace(".00", "") : null));
    return `$${lo && hi && lo !== hi ? `${lo} to $${hi}` : lo || hi}${yearly ? " an hour" : ""}`;
  }
  return c.unpaidMentioned ? "Unpaid" : "Pay not listed";
}

// How the student could reach a place, said only when it isn't the usual website.
function reach(c: Ranked): string {
  if (c.websiteUrl) return "";
  return c.contactEmail ? " · Email only" : c.phone ? " · Phone only" : " · Visit in person";
}

interface Props {
  hs: boolean;
  place: string;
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
  reports: number;
  actions: ReactNode;
  wide: ReactNode;
  onOpen: (c: Ranked) => void;
  onRead: (kind: LeadKind) => void;
  onReview: (kind: LeadKind) => void;
  onRetry: (part: "posted" | "cold") => void;
  onChange: () => void;
}

function Side({ c, status, children }: { c: Ranked; status?: TrackItem["status"]; children: ReactNode }) {
  return (
    <div className="m-side">
      <p className="score" aria-label={`Match score ${c.s} out of 100`}>
        {c.s} <span>match</span>
      </p>
      {status && <p className={`small st-${status}`}>{STATUS_LABEL[status]}</p>}
      {children}
    </div>
  );
}

function More({ shown, total, onMore }: { shown: number; total: number; onMore: () => void }) {
  return shown < total ? (
    <button className="btn ghost more" onClick={onMore}>
      Show more ({total - shown} left)
    </button>
  ) : null;
}

function Posted(p: Props) {
  const [sort, setSort] = useState(0);
  const [shown, setShown] = useState(PAGE);
  const list = [...p.posted];
  if (sort === 1) list.sort((a, b) => (a.d ?? 1e9) - (b.d ?? 1e9));
  if (sort === 2) list.sort((a, b) => new Date(b.created ?? 0).getTime() - new Date(a.created ?? 0).getTime());
  return (
    <section className="part" id="internships" aria-labelledby="h-internships">
      <h2 id="h-internships">Internships</h2>
      <p className="part-sub">
        Real openings in {p.field}, posted by the employers.{p.hs && " Many ask for college students, so each one says what its posting asks for."}
      </p>
      {p.postedState === "loading" ? (
        <p className="reading wait">Searching live listings</p>
      ) : p.postedState === "failed" ? (
        <p className="none">
          The listings search didn&apos;t respond.{" "}
          <button className="link" onClick={() => p.onRetry("posted")}>
            Try it again
          </button>
        </p>
      ) : list.length === 0 ? (
        <p className="none">
          {p.coverage ? (
            <>
              Nobody near you has an opening in {p.field} right now. The companies below are your best shot, or{" "}
              <button className="link" onClick={p.onChange}>
                change your answers
              </button>
              .
            </>
          ) : (
            "Live listings only cover the US, UK, Canada, Australia and Western Europe so far."
          )}
        </p>
      ) : (
        <>
          {list.length > 3 && (
            <div className="sorts" role="group" aria-label="Sort internships by">
              {["Best match", "Closest", "Newest"].map((s, i) => (
                <button key={s} aria-pressed={sort === i} onClick={() => setSort(i)}>
                  {s}
                </button>
              ))}
            </div>
          )}
          {p.checking && <p className="reading small checking">Reading the postings to see who can apply</p>}
          <ol className="matches">
            {list.slice(0, shown).map((c) => {
              const status = p.tracker[c.id]?.status;
              const open = c.openTo ?? "unknown";
              return (
                <li key={c.id}>
                  <div className="m-main">
                    <h3>
                      <button onClick={() => p.onOpen(c)}>{c.title}</button>
                    </h3>
                    <p>
                      {c.company}
                      <span className="small">
                        {" "}
                        · <b>{miles(c.d)}</b> · {c.locationLabel}
                      </span>
                    </p>
                    <p className="small">
                      {payLabel(c)} · {c.remoteGuess === "remote" ? "Remote" : c.remoteGuess === "hybrid" ? "Hybrid" : "In person"} · from {c.source || "Adzuna"}
                    </p>
                    {p.hs && <p className={`open ${open}`}>{OPEN_LABEL[open]}</p>}
                  </div>
                  <Side c={c} status={status}>
                    {c.url && (
                      <a className="btn sm" href={c.url} target="_blank" rel="noopener noreferrer">
                        Apply
                      </a>
                    )}
                    <button className="btn sm ghost" onClick={() => p.onOpen(c)}>
                      Details
                    </button>
                  </Side>
                </li>
              );
            })}
          </ol>
          <More shown={shown} total={list.length} onMore={() => setShown(shown + PAGE * 2)} />
        </>
      )}
    </section>
  );
}

function Leads(p: Props & { kind: LeadKind; list: Ranked[]; title: string; sub: string; none: string }) {
  const [shown, setShown] = useState(p.kind === "company" ? PAGE : PAGE / 2);
  const { running, left, size } = p.batch[p.kind];
  // What the AI has read comes first, best chance at the top; everything else follows by match.
  const read = p.list
    .filter((c) => p.readIds.includes(c.id) && p.pitches[c.id]?.fit !== "long")
    .sort((a, b) => Number(b.yesHere > 0) - Number(a.yesHere > 0) || (p.pitches[a.id] ? FIT_ORDER[p.pitches[a.id].fit] : 3) - (p.pitches[b.id] ? FIT_ORDER[p.pitches[b.id].fit] : 3) || b.s - a.s);
  const list = [...read, ...p.list.filter((c) => !read.includes(c))];
  const ready = read.filter((c) => p.pitches[c.id] && p.pitches[c.id].fit !== "long" && (p.tracker[c.id]?.status ?? "draft") === "draft").length;
  const done = read.filter((c) => p.pitches[c.id]).length;
  const error = running ? "" : (p.list.map((c) => p.errors[c.id]).find(Boolean) ?? "");
  const id = p.kind === "company" ? "companies" : "small-businesses";
  return (
    <section className="part" id={id} aria-labelledby={`h-${id}`}>
      <h2 id={`h-${id}`}>{p.title}</h2>
      <p className="part-sub">{p.sub}</p>
      {p.coldState === "loading" ? (
        <p className="reading wait">Looking them up on the map. This can take up to a minute</p>
      ) : p.coldState === "failed" ? (
        <p className="none">
          The business directory didn&apos;t respond.{" "}
          <button className="link" onClick={() => p.onRetry("cold")}>
            Try it again
          </button>
        </p>
      ) : !list.length ? (
        <p className="none">{p.none}</p>
      ) : (
        <>
          {(read.length > 0 || left > 0) && (
            <div className="cta-row part-bar">
              {ready > 0 && (
                <button className="btn sm" onClick={() => p.onReview(p.kind)}>
                  Review {ready} {ready === 1 ? "email" : "emails"}
                </button>
              )}
              {left > 0 && (
                <button className="btn sm ghost" disabled={running} onClick={() => p.onRead(p.kind)}>
                  {running ? "Reading websites" : `Read ${Math.min(size, left)} more websites`}
                </button>
              )}
              <p className="small" role="status">
                {error || (running ? `${done} of ${read.length} read` : ready > 0 ? "Nothing sends until you approve it." : "")}
              </p>
            </div>
          )}
          <ol className="matches">
            {list.slice(0, Math.max(shown, read.length)).map((c) => {
              const pitch = p.pitches[c.id];
              const status = p.tracker[c.id]?.status;
              return (
                <li key={c.id}>
                  <div className="m-main">
                    <h3>
                      <button onClick={() => p.onOpen(c)}>{c.company}</button>
                    </h3>
                    <p className="small">
                      <b>{miles(c.d)}</b> · {c.chain ? "Chain · " : ""}
                      {c.category} · {c.locationLabel}
                      {reach(c)}
                    </p>
                    {c.yesHere > 0 && <p className="yes">{c.yesHere === 1 ? "1 student got a yes here" : `${c.yesHere} students got a yes here`}</p>}
                    {pitch ? (
                      <div className="m-ai">
                        <p>
                          <span className={`fit ${pitch.fit}`}>{FIT_LABEL[pitch.fit]}</span> {pitch.project}
                        </p>
                        {pitch.quote ? <q className="small">{pitch.quote}</q> : <p className="small">{pitch.reason}</p>}
                        {pitch.mentionsInterns && <p className="open hs">Their website mentions interns</p>}
                      </div>
                    ) : p.reading[c.id] ? (
                      <p className="reading small">Reading their website</p>
                    ) : null}
                    {c.tagNote && <p className="small">{c.tagNote}.</p>}
                  </div>
                  <Side c={c} status={status}>
                    <button className={`btn sm${pitch && pitch.fit !== "long" && (!status || status === "draft") ? "" : " ghost"}`} disabled={p.reading[c.id]} onClick={() => p.onOpen(c)}>
                      {pitch || status ? "Read email" : "Write email"}
                    </button>
                  </Side>
                </li>
              );
            })}
          </ol>
          <More shown={Math.max(shown, read.length)} total={list.length} onMore={() => setShown(shown + PAGE * 2)} />
        </>
      )}
    </section>
  );
}

// Everything the nine answers turned up, best kind of result first: posted internships, then
// companies in the field to email, then local businesses that might want one small project.
export function Matches(p: Props) {
  const count = (state: PartState, n: number) => (state === "loading" ? "..." : String(n));
  const jumps: [string, string, string][] = [
    ["internships", count(p.postedState, p.posted.length), p.posted.length === 1 ? "internship" : "internships"],
    ["companies", count(p.coldState, p.companies.length), p.companies.length === 1 ? "company to email" : "companies to email"],
    ...(p.projects ? [["small-businesses", count(p.coldState, p.projects.length), p.projects.length === 1 ? "small business" : "small businesses"] as [string, string, string]] : []),
  ];
  return (
    <main className="wrap app">
      <header className="app-head">
        <div>
          <h1>Your matches</h1>
          <p>
            From your nine answers, around {p.place}.
          </p>
        </div>
        <div className="cta-row">{p.actions}</div>
      </header>
      <nav className="jumps" aria-label="Kinds of match">
        {jumps.map(([id, n, label]) => (
          <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView(); }}>
            <b>{n}</b> {label}
          </a>
        ))}
      </nav>
      <div className="match-grid">
        <div>
          <Posted {...p} />
          <Leads
            {...p}
            kind="company"
            list={p.companies}
            title="Companies to email"
            sub={`They work in ${p.field} but we found no posted opening. AI reads their website and writes an email asking about an internship.`}
            none={`No companies in ${p.field} turned up within your distance. A longer distance usually helps.`}
          />
          {p.projects && (
            <Leads
              {...p}
              kind="project"
              list={p.projects}
              title="Small businesses to help"
              sub="Want something you can start sooner? AI works out what each place could use and writes the pitch."
              none="No small businesses turned up within your distance."
            />
          )}
        </div>
        <aside>
          <div className="map">
            <h2>Around you</h2>
            <Dial list={p.dial} size={260} />
            <p className="small">Each ring is a distance from where you are. North is up.</p>
          </div>
          <div className="side-note">
            <h2>What replies have taught it</h2>
            <p className="small">
              {p.reports
                ? `${p.reports} ${p.reports === 1 ? "reply" : "replies"} reported by students so far. Places that say yes move up.`
                : "No replies reported yet. Tell the tracker how each place answers, and places that say yes move up."}
            </p>
          </div>
          {p.wide}
        </aside>
      </div>
    </main>
  );
}
