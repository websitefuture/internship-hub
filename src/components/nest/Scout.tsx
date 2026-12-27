"use client";

import { useState } from "react";
import type { Ranked } from "@/lib/learning";
import type { Pitch, TrackItem } from "@/lib/types";
import { STATUS_LABEL } from "./Matches";
import { FIT_LABEL } from "./PitchPanel";

export const SCOUT_BATCH = 5;
const IDEAS = ["run their Instagram", "take product photos", "fix up their website", "help at events", "design flyers and menus"];

interface Props {
  role: string;
  running: boolean;
  picks: Ranked[];
  left: number;
  pitches: Record<string, Pitch>;
  reading: Record<string, boolean>;
  errors: Record<string, string>;
  tracker: Record<string, TrackItem>;
  onRun: (role: string) => void;
  onOpen: (c: Ranked) => void;
  onReview: () => void;
}

// The AI half of the results: name the work you want, and it reads nearby businesses' websites one
// after another, decides which need that, and lines up an email for each.
export function Scout(p: Props) {
  const [role, setRole] = useState(p.role);
  const same = role.trim().toLowerCase() === p.role.trim().toLowerCase();
  const done = p.picks.filter((c) => p.pitches[c.id]);
  const order = { good: 0, possible: 1, long: 2 } as const;
  const rows = [...p.picks].sort((a, b) => Number(b.yesHere > 0) - Number(a.yesHere > 0) || (p.pitches[a.id] ? order[p.pitches[a.id].fit] : 3) - (p.pitches[b.id] ? order[p.pitches[b.id].fit] : 3) || b.s - a.s);
  const ready = done.filter((c) => p.pitches[c.id].fit !== "long" && (!p.tracker[c.id] || p.tracker[c.id].status === "draft")).length;
  const firstError = p.picks.map((c) => p.errors[c.id]).find(Boolean);

  return (
    <section className="scout" aria-label="AI scout">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (role.trim()) p.onRun(role.trim());
        }}
      >
        <label htmlFor="scout-role">Find businesses that need someone to</label>
        <div className="scout-in">
          <input id="scout-role" type="text" value={role} maxLength={60} placeholder="run their Instagram" onChange={(e) => setRole(e.target.value)} />
          <button className="btn" disabled={p.running || !role.trim() || (same && !p.left)}>
            {p.running ? "Reading websites" : same && p.picks.length ? `Read ${Math.min(SCOUT_BATCH, p.left)} more` : "Find them"}
          </button>
        </div>
        <p className="ideas small">
          Try{" "}
          {IDEAS.map((x) => (
            <button key={x} type="button" className="link" onClick={() => setRole(x)}>
              {x}
            </button>
          ))}
        </p>
      </form>

      {p.picks.length > 0 && (
        <>
          <ul className="scout-list" aria-live="polite">
            {rows.map((c) => {
              const pitch = p.pitches[c.id];
              const status = p.tracker[c.id]?.status;
              return (
                <li key={c.id}>
                  <button onClick={() => p.onOpen(c)} disabled={!pitch && !p.errors[c.id]}>
                    <span className="s-co">
                      {c.company}
                      <span className="small">
                        {c.d === null ? c.category : `${c.d.toFixed(1)} mi · ${c.category}`}
                        {c.yesHere > 0 && <b className="yes">{c.yesHere === 1 ? "1 student got a yes" : `${c.yesHere} students got a yes`}</b>}
                      </span>
                    </span>
                    {pitch ? (
                      <>
                        <span className="s-why">
                          <b>{pitch.project}</b>
                          {pitch.quote ? <q>{pitch.quote}</q> : <span className="small">{pitch.reason}</span>}
                        </span>
                        <span className={`fit ${pitch.fit}`}>{status && status !== "draft" ? STATUS_LABEL[status] : FIT_LABEL[pitch.fit]}</span>
                      </>
                    ) : p.reading[c.id] ? (
                      <span className="reading">Reading their website</span>
                    ) : (
                      <span className="small">{p.errors[c.id] ? "Couldn't read this one" : "Next up"}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="cta-row scout-foot">
            {ready > 0 && (
              <button className="btn" onClick={p.onReview}>
                Review {ready} {ready === 1 ? "email" : "emails"}
              </button>
            )}
            <p className="small" role="status">
              {firstError && !p.running ? firstError : p.running ? `${done.length} of ${p.picks.length} read` : ready > 0 ? "Each one is written and waiting. Nothing sends until you approve it." : "No strong picks in this batch. Read a few more, or try different work."}
            </p>
          </div>
        </>
      )}
    </section>
  );
}
