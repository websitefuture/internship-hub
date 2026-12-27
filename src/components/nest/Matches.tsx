"use client";

import { useState, type ReactNode } from "react";
import Dial, { type DialPoint } from "@/components/Dial";
import type { Ranked } from "@/lib/learning";
import type { Pitch, TrackItem } from "@/lib/types";
import { FIT_LABEL } from "./PitchPanel";

const PAGE = 20;
export const STATUS_LABEL: Record<TrackItem["status"], string> = { draft: "Draft saved", sent: "Waiting for a reply", yes: "Said yes", no: "Said no", none: "No reply" };

function payLabel(c: Ranked): string {
  if (c.salaryMin || c.salaryMax) {
    const [lo, hi] = [c.salaryMin, c.salaryMax].map((n) => (n ? Math.round(n).toLocaleString() : null));
    return `${c.salaryIsPredicted ? "Est. " : ""}${lo && hi && lo !== hi ? `${lo} to ${hi}` : lo || hi} a year`;
  }
  return c.unpaidMentioned ? "Unpaid" : "Pay not listed";
}

const miles = (d: number | null) => (d === null ? "Remote" : `${d < 10 ? d.toFixed(1) : Math.round(d)} mi`);

function why(c: Ranked): string {
  const strong: Record<string, string> = { Commute: "it's close", "Role fit": "it fits the work you want", Pay: "it looks paid", Mode: "the setup is what you asked for" };
  const weak: Record<string, string> = { Commute: "it's a longer trip", "Role fit": "the work is less of a match", Pay: "pay isn't confirmed", Mode: "the setup isn't quite what you asked for" };
  return c.best[1] - c.worst[1] < 0.25 ? "Solid on distance, fit and pay." : `Ranked here because ${strong[c.best[0]]}, though ${weak[c.worst[0]]}.`;
}

// How the student could reach a place, said only when it isn't the usual website.
function reach(c: Ranked): string {
  if (c.websiteUrl) return "";
  return c.contactEmail ? " · Email only" : c.phone ? " · Phone only" : " · Visit in person";
}

interface Props {
  hs: boolean;
  list: Ranked[];
  title: string;
  summary: string;
  emptyText: string;
  dial: DialPoint[];
  pitches: Record<string, Pitch>;
  reading: Record<string, boolean>;
  tracker: Record<string, TrackItem>;
  reports: number;
  actions: ReactNode;
  wide: ReactNode;
  scout: ReactNode;
  // Businesses already shown in the scout, so the list below does not repeat them.
  scouted: string[];
  onOpen: (c: Ranked) => void;
}

export function Matches(p: Props) {
  const [sort, setSort] = useState(0);
  const [shown, setShown] = useState(PAGE);
  const list = p.list.filter((c) => !p.scouted.includes(c.id));
  if (sort === 1) list.sort((a, b) => (a.d ?? 1e9) - (b.d ?? 1e9));
  if (sort === 2) list.sort((a, b) => new Date(b.created ?? 0).getTime() - new Date(a.created ?? 0).getTime());
  const sorts = p.hs ? ["Best match", "Closest"] : ["Best match", "Closest", "Newest"];

  return (
    <main className="wrap app">
      <header className="app-head">
        <div>
          <h1>{p.title}</h1>
          <p>{p.summary}</p>
        </div>
        <div className="cta-row">{p.actions}</div>
      </header>
      {p.list.length === 0 ? (
        <p className="empty">{p.emptyText}</p>
      ) : (
        <div className="match-grid">
          <div>
            {p.scout}
            <div className="list-head">
              {p.scouted.length > 0 && <h2>More near you</h2>}
              <div className="sorts" role="group" aria-label="Sort by">
              {sorts.map((s, i) => (
                <button key={s} aria-pressed={sort === i} onClick={() => setSort(i)}>
                  {s}
                </button>
              ))}
              </div>
            </div>
            <ol className="matches">
              {list.slice(0, shown).map((c) => {
                const pitch = p.pitches[c.id];
                const status = p.tracker[c.id]?.status;
                return (
                  <li key={c.id} className={c.yesHere ? "said-yes" : ""}>
                    <div className="m-main">
                      {c.yesHere > 0 && (
                        <p className="yes small">
                          {c.yesHere} {c.yesHere === 1 ? "student" : "students"} reported a yes here
                        </p>
                      )}
                      <h2>
                        <button onClick={() => p.onOpen(c)}>{c.coldOutreach ? c.company : c.title}</button>
                      </h2>
                      <p className="small">
                        <b>{miles(c.d)}</b> · {c.chain ? "Chain · " : ""}{c.coldOutreach ? c.category : c.company} · {c.locationLabel}
                        {c.coldOutreach && reach(c)}
                      </p>
                      {c.coldOutreach ? (
                        pitch ? (
                          <p className="m-ai">
                            <span className={`fit ${pitch.fit}`}>{FIT_LABEL[pitch.fit]}</span> {pitch.project}
                          </p>
                        ) : p.reading[c.id] ? (
                          <p className="reading small">Reading their website</p>
                        ) : null
                      ) : (
                        <p className="small">
                          {payLabel(c)} · {c.remoteGuess === "remote" ? "Remote" : c.remoteGuess === "hybrid" ? "Hybrid" : "In person"} · from {c.source || "Adzuna"}
                        </p>
                      )}
                      {(c.tagNote || !c.coldOutreach) && <p className="small dim">{c.tagNote ? `${c.tagNote}.` : why(c)}</p>}
                    </div>
                    <div className="m-side">
                      <p className="score" aria-label={`Match score ${c.s} out of 100`}>
                        {c.s} <span>match</span>
                      </p>
                      {status ? <p className={`small st-${status}`}>{STATUS_LABEL[status]}</p> : null}
                      {c.url ? (
                        <a className="btn sm" href={c.url} target="_blank" rel="noopener noreferrer">
                          Apply
                        </a>
                      ) : null}
                      <button className={`btn sm${c.url || !pitch || pitch.fit === "long" || (status && status !== "draft") ? " ghost" : ""}`} onClick={() => p.onOpen(c)}>
                        {c.url ? "Track" : pitch || status ? "Read email" : "Write email"}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
            {shown < list.length && (
              <button className="btn ghost more" onClick={() => setShown(shown + PAGE)}>
                Show {Math.min(PAGE, list.length - shown)} more of {list.length}
              </button>
            )}
          </div>
          <aside>
            <div className="map">
              <h2>Around you</h2>
              <Dial list={p.dial} size={260} />
              <p className="small">Each ring is a distance from where you are. North is up.</p>
            </div>
            {p.hs && (
              <div className="side-note">
                <h2>What replies have taught it</h2>
                <p className="small">
                  {p.reports
                    ? `${p.reports} ${p.reports === 1 ? "reply" : "replies"} reported by students so far. Places that say yes move up.`
                    : "No replies reported yet. Yours will be the first to change the ranking, so tell the tracker how each place answers."}
                </p>
              </div>
            )}
            {p.wide}
          </aside>
        </div>
      )}
    </main>
  );
}
