"use client";

import { useState, type ReactNode } from "react";
import Dial, { type DialPoint } from "@/components/Dial";
import type { Ranked } from "@/lib/learning";
import type { Pitch, TrackItem } from "@/lib/types";

export const STATUS_LABEL: Record<TrackItem["status"], string> = { draft: "Draft saved", sent: "Waiting for a reply", yes: "Said yes", no: "Said no", none: "No reply" };
export const OPEN_LABEL = { hs: "Open to high schoolers", any: "No college requirement found", unknown: "Check who can apply", adult: "You must be 18 or older", college: "Asks for college students" } as const;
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
    return `$${lo && hi && lo !== hi ? `${lo} to $${hi}` : lo || hi}${yearly ? "/hr" : ""}`;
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
  onChange: () => void;
}

// One number a student can read at a glance: how good this one is for them, out of ten.
function Score({ s }: { s: number }) {
  return (
    <p className="score" aria-label={`Score ${s / 10} out of 10`}>
      {s >= 100 ? "10" : (s / 10).toFixed(1)}
      <span>/10</span>
    </p>
  );
}

function More({ shown, total, onMore }: { shown: number; total: number; onMore: () => void }) {
  return shown < total ? (
    <button className="btn ghost more" onClick={onMore}>
      Show more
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
      {p.postedState === "loading" ? (
        <p className="reading wait">Searching</p>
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
              We found no openings in {p.field} near you{p.hs ? " that take high schoolers" : ""} right now. The companies below are your best shot, or{" "}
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
              {["Top score", "Closest", "Newest"].map((s, i) => (
                <button key={s} aria-pressed={sort === i} onClick={() => setSort(i)}>
                  {s}
                </button>
              ))}
            </div>
          )}
          {p.checking && <p className="reading small checking">Taking out the ones for college students</p>}
          <ol className="matches">
            {list.slice(0, shown).map((c) => {
              const status = p.tracker[c.id]?.status;
              const open = c.openTo ?? "unknown";
              return (
                <li key={c.id}>
                  <Score s={c.s} />
                  <div className="m-main">
                    <h3>
                      <button onClick={() => p.onOpen(c)}>{c.title}</button>
                    </h3>
                    <p className="m-line">{[c.company, miles(c.d), payLabel(c)].filter(Boolean).join(" · ")}</p>
                    {p.hs && (open === "hs" || open === "adult" || (open === "unknown" && !p.checking)) && <p className={`open ${open}`}>{OPEN_LABEL[open]}</p>}
                    {status && <p className={`open st-${status}`}>{STATUS_LABEL[status]}</p>}
                  </div>
                  <div className="m-side">
                    {c.url && (
                      <a className="btn sm" href={c.url} target="_blank" rel="noopener noreferrer">
                        Apply
                      </a>
                    )}
                    <button className="btn sm ghost" onClick={() => p.onOpen(c)}>
                      Details
                    </button>
                  </div>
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
  // Everything the AI has read is always on screen, and what is on screen runs by score.
  const read = p.list.filter((c) => p.readIds.includes(c.id) && p.pitches[c.id]?.fit !== "long");
  const visible = Math.max(shown, read.length);
  const list = [...read, ...p.list.filter((c) => !read.includes(c))].slice(0, visible).sort((a, b) => Number(b.yesHere > 0) - Number(a.yesHere > 0) || b.s - a.s);
  const ready = read.filter((c) => p.pitches[c.id] && p.pitches[c.id].fit !== "long" && (p.tracker[c.id]?.status ?? "draft") === "draft").length;
  const error = running ? "" : (p.list.map((c) => p.errors[c.id]).find(Boolean) ?? "");
  const id = p.kind === "company" ? "companies" : "small-businesses";
  return (
    <section className="part" id={id} aria-labelledby={`h-${id}`}>
      <h2 id={`h-${id}`}>{p.title}</h2>
      {p.sub && <p className="part-sub">{p.sub}</p>}
      {p.coldState === "loading" ? (
        <p className="reading wait">Searching</p>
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
                  {running ? "Writing" : `Write ${Math.min(size, left)} more`}
                </button>
              )}
              <p className="small" role="status">
                {error}
              </p>
            </div>
          )}
          <ol className="matches">
            {list.map((c) => {
              const pitch = p.pitches[c.id];
              const status = p.tracker[c.id]?.status;
              return (
                <li key={c.id}>
                  <Score s={c.s} />
                  <div className="m-main">
                    <h3>
                      <button onClick={() => p.onOpen(c)}>{c.company}</button>
                    </h3>
                    <p className="m-line">{[c.category, miles(c.d)].join(" · ")}</p>
                    {c.yesHere > 0 && <p className="open hs">{c.yesHere === 1 ? "1 student got a yes here" : `${c.yesHere} students got a yes here`}</p>}
                    {status && status !== "draft" ? (
                      <p className={`open st-${status}`}>{STATUS_LABEL[status]}</p>
                    ) : pitch && p.kind === "project" ? (
                      <p className="m-ai">{pitch.project}</p>
                    ) : !pitch && p.reading[c.id] ? (
                      <p className="m-ai reading">Writing the email</p>
                    ) : null}
                  </div>
                  <div className="m-side">
                    <button className={`btn sm${pitch && pitch.fit !== "long" && (!status || status === "draft") ? "" : " ghost"}`} disabled={p.reading[c.id]} onClick={() => p.onOpen(c)}>
                      {pitch || status ? "Read email" : "Write email"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
          <More shown={visible} total={p.list.length} onMore={() => setShown(shown + PAGE * 2)} />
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
    ["companies", count(p.coldState, p.companies.length), p.companies.length === 1 ? "company" : "companies"],
    ...(p.projects ? [["small-businesses", count(p.coldState, p.projects.length), p.projects.length === 1 ? "small business" : "small businesses"] as [string, string, string]] : []),
  ];
  return (
    <main className="wrap app">
      <header className="app-head">
        <div>
          <h1>Your matches</h1>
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
            sub="No posted opening, so ask for one."
            none={`No companies in ${p.field} within your distance.`}
          />
          {p.projects && (
            <Leads
              {...p}
              kind="project"
              list={p.projects}
              title="Small businesses to help"
              sub=""
              none="None within your distance."
            />
          )}
        </div>
        <aside>
          <div className="map">
            <h2>Around you</h2>
            <Dial list={p.dial} size={260} />
          </div>
          {p.wide}
        </aside>
      </div>
    </main>
  );
}
