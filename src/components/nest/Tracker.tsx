"use client";

import { useState } from "react";
import { aiErrorText, fetchFollowUp } from "@/lib/clientApi";
import { fill, gmail, mailto, type Details } from "@/lib/email";
import type { ReplyResult, TrackItem } from "@/lib/types";

export const FOLLOW_UP_DAYS = 5;
const DAY = 864e5;

interface Props {
  items: TrackItem[];
  pro: boolean;
  now: number;
  details: Details;
  emailFor: (id: string) => string;
  onOpen: (t: TrackItem) => void;
  onUpdate: (id: string, patch: Partial<TrackItem>) => void;
  onReply: (id: string, r: ReplyResult | null) => void;
  onRemove: (id: string) => void;
  onPro: () => void;
  onPractice: (id: string) => void;
  onMatches: () => void;
}

export const followUpDue = (t: TrackItem, now: number) => t.status === "sent" && !t.followUpSentAt && now - (t.sentAt ?? now) >= FOLLOW_UP_DAYS * DAY;

function FollowUp({ t, p }: { t: TrackItem; p: Props }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [opened, setOpened] = useState(false);
  const id = t.listing.id;
  const days = Math.floor((p.now - (t.sentAt ?? p.now)) / DAY);

  if (!p.pro)
    return (
      <p className="small">
        {days} days with no reply. One polite follow-up is fine.{" "}
        <button className="link" onClick={p.onPro}>
          Nest Pro writes it for you
        </button>
      </p>
    );
  if (t.followUp === undefined)
    return (
      <div className="cta-row">
        <button
          className="btn sm"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setErr("");
            try {
              const m = await fetchFollowUp(t.listing.company, t.project ?? "", t.offer ?? "");
              p.onUpdate(id, { followUp: fill(`Hi ${t.listing.company} team,\n\n${m}\n\nThank you,\n[Your name]\n[Your phone or email]`, p.details) });
            } catch (e) {
              setErr(aiErrorText(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Writing" : "Write a follow-up"}
        </button>
        <span className="small" role="status">
          {err || `${days} days with no reply`}
        </span>
      </div>
    );
  const subject = `Re: ${t.subject}`;
  const to = p.emailFor(id);
  return (
    <div className="followup">
      <label>
        Follow-up
        <textarea rows={8} value={t.followUp} onChange={(e) => p.onUpdate(id, { followUp: e.target.value })} />
      </label>
      <p className="serif red">Draft only. Nothing sent.</p>
      <div className="cta-row">
        <a className="btn sm" href={gmail(to, subject, t.followUp)} target="_blank" rel="noopener noreferrer" onClick={() => setOpened(true)}>
          Approve and open in Gmail
        </a>
        <a className="btn ghost sm" href={mailto(to, subject, t.followUp)} onClick={() => setOpened(true)}>
          Other email app
        </a>
        {opened && (
          <button className="btn sm lime" onClick={() => p.onUpdate(id, { followUpSentAt: Date.now() })}>
            I sent it
          </button>
        )}
      </div>
    </div>
  );
}

function Row({ t, p }: { t: TrackItem; p: Props }) {
  const id = t.listing.id;
  const cold = t.listing.coldOutreach;
  const due = followUpDue(t, p.now);
  const date = (n?: number) => (n ? new Date(n).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "");
  return (
    <li>
      <div className="t-head">
        <div>
          <h3>
            <button onClick={() => p.onOpen(t)}>{cold ? t.listing.company : t.listing.title}</button>
          </h3>
          <p className="small">
            {t.project || (cold ? t.listing.category : t.listing.company)}
            {t.sentAt ? ` · sent ${date(t.sentAt)}` : ""}
            {t.followUpSentAt ? ` · followed up ${date(t.followUpSentAt)}` : ""}
          </p>
        </div>
        {t.status === "draft" ? (
          <div className="cta-row">
            <button className="btn sm" onClick={() => p.onOpen(t)}>
              Review draft
            </button>
            {!cold && (
              <button className="btn ghost sm" onClick={() => p.onUpdate(id, { status: "sent", sentAt: Date.now() })}>
                I applied
              </button>
            )}
            <button className="link" onClick={() => p.onRemove(id)}>
              Remove
            </button>
          </div>
        ) : (
          <div className="answers" role="group" aria-label={`How did ${t.listing.company} answer?`}>
            {(["yes", "no", "none"] as const).map((r) => (
              <button key={r} aria-pressed={t.status === r} className={r} onClick={() => p.onReply(id, t.status === r ? null : r)}>
                {r === "yes" ? "Yes" : r === "no" ? "No" : "No reply"}
              </button>
            ))}
          </div>
        )}
      </div>
      {cold && due && <FollowUp t={t} p={p} />}
      {t.status === "sent" && !due && !t.followUpSentAt && cold && (
        <p className="small dim">Follow up on {date((t.sentAt ?? p.now) + FOLLOW_UP_DAYS * DAY)} if you haven&apos;t heard back.</p>
      )}
      {t.status === "yes" && (
        <p className="small">
          Nice work.{" "}
          <button className="link" onClick={() => p.onPractice(id)}>
            Practice the conversation
          </button>
        </p>
      )}
    </li>
  );
}

export function Tracker(p: Props) {
  const groups: [string, TrackItem[]][] = [
    ["Follow up now", p.items.filter((t) => followUpDue(t, p.now))],
    ["Waiting", p.items.filter((t) => t.status === "sent" && !followUpDue(t, p.now))],
    ["Drafts", p.items.filter((t) => t.status === "draft")],
    ["Answered", p.items.filter((t) => t.status === "yes" || t.status === "no" || t.status === "none")],
  ];
  const sent = p.items.filter((t) => t.status !== "draft").length;
  const yes = p.items.filter((t) => t.status === "yes").length;
  return (
    <main className="wrap app narrow">
      <header className="app-head">
        <div>
          <h1>Tracker</h1>
          <p>{p.items.length ? `${sent} sent, ${yes} said yes. When a place answers, tell the tracker. It helps the next student too.` : "Every pitch you write shows up here, with its reply."}</p>
        </div>
      </header>
      {p.items.length === 0 && (
        <div className="empty">
          <p>Nothing here yet. Open a business and write your first pitch.</p>
          <button className="btn" onClick={p.onMatches}>
            Go to matches
          </button>
        </div>
      )}
      {groups.map(([name, list]) =>
        list.length ? (
          <section className="t-group" key={name}>
            <h2>
              {name} <span>{list.length}</span>
            </h2>
            <ul>
              {list
                .sort((a, b) => b.updatedAt - a.updatedAt)
                .map((t) => (
                  <Row key={t.listing.id} t={t} p={p} />
                ))}
            </ul>
          </section>
        ) : null,
      )}
    </main>
  );
}
