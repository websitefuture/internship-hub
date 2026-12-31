"use client";

import { useState } from "react";
import { AlarmClock, ArrowRight, CheckCheck, ChevronDown, ChevronRight, Clock3, FilePenLine, Inbox, MessageCircle, Send, Trash2 } from "lucide-react";
import { openGmailDraft } from "@/components/ViewTracker";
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
      <button className="workspace-link" onClick={p.onPro}>
        Draft a follow-up with Nest Pro <ArrowRight size={18} aria-hidden="true" />
      </button>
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
        <span role="status" className={err ? "red" : undefined}>{err || `${days} days with no reply`}</span>
      </div>
    );
  const subject = `Re: ${t.subject}`;
  const to = p.emailFor(id);
  return (
    <div className="track-followup">
      <label>
        Follow-up draft
        <textarea rows={8} value={t.followUp} onChange={(e) => p.onUpdate(id, { followUp: e.target.value })} />
      </label>
      <div className="cta-row">
        <button className="btn sm" onClick={() => {
          const ok = openGmailDraft(gmail(to, subject, t.followUp ?? ""));
          setOpened(ok);
          setErr(ok ? "" : "Allow pop-ups to open your draft in Gmail.");
        }}>
          Approve and open in Gmail
        </button>
        {err && <span role="alert">{err}</span>}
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
  const name = cold ? t.listing.company : t.listing.title;
  const info = [
    t.project || (cold ? t.listing.category : t.listing.company),
    t.sentAt && `Sent ${date(t.sentAt)}`,
    t.followUpSentAt && `Followed up ${date(t.followUpSentAt)}`,
  ].filter(Boolean);
  return (
    <li>
      <div className="track-entry">
        <div>
          <h3>
            <button onClick={() => p.onOpen(t)}>
              {name}
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </h3>
          {info.length > 0 && <p>{info.join(" · ")}</p>}
        </div>
        {t.status === "draft" ? (
          <div className="track-actions">
            <button className="btn sm" onClick={() => p.onOpen(t)}>
              Review draft
            </button>
            {!cold && (
              <button className="btn ghost sm" onClick={() => p.onUpdate(id, { status: "sent", sentAt: Date.now() })}>
                I applied
              </button>
            )}
            <button className="track-remove" title="Remove draft" aria-label={`Remove draft for ${name}`} onClick={() => p.onRemove(id)}>
              <Trash2 size={18} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="track-reply" data-reply={t.status}>
            <select
              aria-label={`Reply from ${t.listing.company}`}
              value={t.status}
              onChange={(e) => p.onReply(id, e.target.value === "sent" ? null : (e.target.value as ReplyResult))}
            >
              <option value="sent">{t.status === "sent" ? "Log reply" : "Still waiting"}</option>
              <option value="yes">Said yes</option>
              <option value="no">Said no</option>
              <option value="none">No reply</option>
            </select>
            <ChevronDown size={18} aria-hidden="true" />
          </div>
        )}
      </div>
      {cold && due && <FollowUp t={t} p={p} />}
      {t.status === "yes" && (
        <button className="workspace-link" onClick={() => p.onPractice(id)}>
          <MessageCircle size={18} aria-hidden="true" /> Practice interview
        </button>
      )}
    </li>
  );
}

export function Tracker(p: Props) {
  if (p.items.length === 0) {
    return (
      <main className="wrap app narrow workspace">
        <div className="workspace-intro">
          <svg className="workspace-art" aria-hidden="true" viewBox="0 0 212 146" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 67Q22 66 23 55q1 11 11 12-10 1-11 12-1-11-11-12ZM169 38q13-1 15-16 2 15 15 16-13 2-15 17-2-15-15-17Z" fill="var(--lime)" />
            <path d="m49 17 4 6 4-6-4-7ZM175 112l4 7 4-7-4-7Z" fill="var(--sky)" />
            <g transform="rotate(-8 106 78)">
              <path d="m44 64 54-39a13 13 0 0 1 16 0l54 39v48a11 11 0 0 1-11 11H55a11 11 0 0 1-11-11Z" fill="var(--fold-shade)" />
              <rect x="60" y="30" width="92" height="77" rx="7" fill="var(--ink)" />
              <path d="M77 49h45M77 60h58M77 71h32" stroke="color-mix(in srgb, var(--ink-3) 80%, var(--paper))" strokeWidth="5" />
              <path d="m44 64 62 36 62-36v48a11 11 0 0 1-11 11H55a11 11 0 0 1-11-11Z" fill="var(--orange)" />
              <path d="m47 119 51-33q8-5 16 0l51 33q-3 4-8 4H55q-5 0-8-4Z" fill="var(--orange-text)" />
              <path d="m51 118 47-31q8-5 16 0l47 31" stroke="var(--fold-highlight)" strokeWidth="2.5" />
            </g>
          </svg>
          <h1>Your tracker</h1>
          <p>Edit an email in your matches to save the draft here and track replies.</p>
          <button className="btn" onClick={p.onMatches}>
            Find internships <ArrowRight size={20} aria-hidden="true" />
          </button>
        </div>
      </main>
    );
  }
  const groups: [string, typeof Inbox, string, TrackItem[]][] = [
    ["Follow up", AlarmClock, "var(--orange)", p.items.filter((t) => followUpDue(t, p.now))],
    ["Waiting", Clock3, "var(--sky)", p.items.filter((t) => t.status === "sent" && !followUpDue(t, p.now))],
    ["Drafts", FilePenLine, "var(--amber)", p.items.filter((t) => t.status === "draft")],
    ["Outcomes", Inbox, "var(--lime)", p.items.filter((t) => t.status === "yes" || t.status === "no" || t.status === "none")],
  ];
  const sent = p.items.filter((t) => t.status !== "draft").length;
  const yes = p.items.filter((t) => t.status === "yes").length;
  return (
    <main className="wrap app narrow workspace">
      <header className="workspace-head">
        <h1>Your tracker</h1>
        {sent > 0 && (
          <p className="track-totals" role="status">
            <span><Send size={18} aria-hidden="true" /> {sent} sent</span>
            <span><CheckCheck size={20} aria-hidden="true" /> {yes} said yes</span>
          </p>
        )}
      </header>
      {groups.map(([name, Icon, color, list]) =>
        list.length ? (
          <section className="track-group" key={name}>
            <h2>
              <Icon size={22} color={color} aria-hidden="true" />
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
