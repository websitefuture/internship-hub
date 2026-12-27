"use client";

import { useEffect, useRef, useState } from "react";
import { aiErrorText, ApiError, sendEmail } from "@/lib/clientApi";
import { blanksIn, buildEmail, fill, gmail, mailto, type Details, type EmailContext } from "@/lib/email";
import { OPEN_LABEL } from "./Matches";
import type { Pitch, ScoredListing, TrackItem } from "@/lib/types";

export const FIT_LABEL: Record<Pitch["fit"], string> = { good: "Good chance", possible: "Possible", long: "Long shot" };

const FIELDS: [keyof Details, string, string][] = [
  ["name", "Your name", "Sam Lee"],
  ["grade", "Grade", "10th grade"],
  ["school", "School", "Lincoln High"],
  ["contact", "Your email or phone", "sam@email.com"],
  ["free", "When you're free", "weekdays after 3:30"],
];

interface Props {
  c: ScoredListing;
  item?: TrackItem;
  pitch: Pitch | null;
  loading: boolean;
  error: string;
  details: Details;
  context: EmailContext;
  inCalifornia: boolean;
  queue: [number, number] | null;
  canSend: boolean;
  onConnect?: () => void;
  onNext: () => void;
  onDetails: (d: Details) => void;
  onRetry: () => void;
  onSaveDraft: (subject: string, body: string) => void;
  onSent: (subject: string, body: string) => void;
  onClose: () => void;
}

export function PitchPanel(p: Props) {
  const { c, item, pitch, details } = p;
  const ref = useRef<HTMLDialogElement>(null);
  const [edited, setEdited] = useState<{ subject: string; body: string } | null>(item ? { subject: item.subject, body: item.body } : null);
  const [opened, setOpened] = useState(false);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [address, setAddress] = useState("");
  const [editing, setEditing] = useState(false);
  const [detailsOpen] = useState(() => FIELDS.some(([k]) => !details[k].trim()));

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    // Start on the name of the business, not on the close button.
    d?.querySelector("h2")?.focus({ preventScroll: true });
  }, []);

  const base = edited ?? buildEmail(c, pitch, p.context);
  const subject = fill(base.subject, details);
  const body = fill(base.body, details);
  const blanks = blanksIn(`${subject}\n${body}`);
  const to = address.trim() || c.contactEmail || pitch?.email || "";
  const last = !p.queue || p.queue[0] === p.queue[1];
  const sent = item && item.status !== "draft";
  const site = c.websiteUrl;

  function change(next: { subject: string; body: string }) {
    setEdited(next);
    setNote("");
    p.onSaveDraft(next.subject, next.body);
  }
  function approve(href: string) {
    p.onSaveDraft(subject, body);
    setOpened(true);
    window.open(href, href.startsWith("mailto:") ? "_self" : "_blank", "noopener");
  }
  async function send() {
    setSending(true);
    setNote("");
    try {
      await sendEmail(to, subject, body);
      p.onSent(subject, body);
      p.onNext();
    } catch (e) {
      const code = e instanceof ApiError ? e.message : "";
      setNote(
        code === "connect"
          ? "Gmail needs connecting again. It only stays connected for an hour."
          : code === "address"
            ? "That email address doesn't look right."
            : code === "your_limit"
              ? aiErrorText(e)
              : "Gmail didn't send it. Nothing went out. Try again, or open it in Gmail instead.",
      );
    } finally {
      setSending(false);
    }
  }
  function copy() {
    navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`).then(
      () => {
        p.onSaveDraft(subject, body);
        setOpened(true);
        setNote("Copied. Paste it into your email or their contact form.");
      },
      () => setNote("Your browser blocked copying. Select the text and copy it yourself."),
    );
  }

  return (
    <dialog ref={ref} className="panel" aria-labelledby="panel-title" onClose={p.onClose} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <div className="panel-in">
        <button className="x" onClick={() => ref.current?.close()} aria-label="Close">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path d="M3 3l12 12M15 3L3 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
        {p.queue && (
          <p className="small">
            Email {p.queue[0]} of {p.queue[1]}
          </p>
        )}
        <h2 id="panel-title" tabIndex={-1}>{c.coldOutreach ? c.company : c.title}</h2>
        <p className="small">
          {c.coldOutreach ? c.category : c.company} · {c.locationLabel}
          {c.d !== null && ` · ${c.d < 10 ? c.d.toFixed(1) : Math.round(c.d)} mi`}
        </p>

        {c.coldOutreach && (
          <section className="read" aria-live="polite">
            {p.loading ? (
              <p className="reading">{site ? `Reading ${c.company}'s website` : "Working out what to say"}</p>
            ) : pitch ? (
              <>
                <p className={`fit ${pitch.fit}`}>{FIT_LABEL[pitch.fit]}</p>
                <p className="read-project">{pitch.project}</p>
                <p>{pitch.reason}</p>
                {pitch.quote ? (
                  <blockquote>
                    <p>&ldquo;{pitch.quote}&rdquo;</p>
                    <a href={pitch.quoteUrl} target="_blank" rel="noopener noreferrer">
                      Found on their website
                    </a>
                  </blockquote>
                ) : (
                  <p className="small">
                    {pitch.readSite
                      ? "The AI read their site but had no exact line to quote, so the email doesn't mention one."
                      : `${site ? "Their website couldn't be read" : "There's no website on record"}, so this is a guess from the type of business.`}
                  </p>
                )}
                {pitch.careersUrl && (
                  <p>
                    {pitch.mentionsInterns ? "Their website mentions interns. " : ""}
                    <a href={pitch.careersUrl} target="_blank" rel="noopener noreferrer">
                      Check their jobs page
                    </a>{" "}
                    before you write.
                  </p>
                )}
                <p className="small">An AI prediction, not a promise. We found no posted opening here.</p>
              </>
            ) : (
              <>
                <p>{p.error || "No pitch yet."}</p>
                <button className="btn ghost sm" onClick={p.onRetry}>
                  Try again
                </button>
              </>
            )}
          </section>
        )}

        {c.coldOutreach && (
          <p className="contacts">
            {site && (
              <a href={site} target="_blank" rel="noopener noreferrer">
                Website
              </a>
            )}
            {c.phone && <a href={`tel:${c.phone}`}>{c.phone}</a>}
            {to && <a href={`mailto:${to}`}>{to}</a>}
            {!site && !c.phone && !to && <span className="small">No website, phone or email on record. Try stopping by in person.</span>}
          </p>
        )}
        {!c.coldOutreach && p.context.hs && (
          <p className={`open ${c.openTo ?? "unknown"} open-lead`}>
            {OPEN_LABEL[c.openTo ?? "unknown"]}
            {(c.openTo === "college" || !c.openTo || c.openTo === "unknown") && <span className="small"> The email below asks if they&apos;d consider a high schooler.</span>}
          </p>
        )}
        {!c.coldOutreach && c.description && <p className="about">{c.description.slice(0, 700)}{c.description.length > 700 ? "..." : ""}</p>}
        {!c.coldOutreach && c.url && (
          <p className="contacts">
            <a className="btn sm" href={c.url} target="_blank" rel="noopener noreferrer">
              Open the listing
            </a>
          </p>
        )}

        {!p.loading && (
          <section className="mail">
            {!c.coldOutreach && <h3 className="ask">Have a question first? Send this.</h3>}
            <div className="letter">
              {c.coldOutreach && (
                <label className="l-row">
                  <span>To</span>
                  <input type="text" inputMode="email" value={address || c.contactEmail || pitch?.email || ""} placeholder="Not found. Check their contact page" onChange={(e) => setAddress(e.target.value)} />
                </label>
              )}
              <label className="l-row">
                <span>Subject</span>
                <input type="text" value={subject} onChange={(e) => change({ subject: e.target.value, body })} />
              </label>
              {editing ? (
                <textarea aria-label="Email" autoFocus value={body} rows={14} onChange={(e) => change({ subject, body: e.target.value })} />
              ) : (
                <div className="l-body">
                  {body.split(/(\[[^\]\n]{2,120}\])/).map((x, i) => (i % 2 ? <mark key={i}>{x.slice(1, -1)}</mark> : x))}
                </div>
              )}
              <div className="l-foot">
                <p className={sent ? "serif green" : "serif red"}>{sent ? "You marked this as sent." : "Draft only. Nothing sent."}</p>
                <button className="link" onClick={() => setEditing(!editing)}>
                  {editing ? "Done editing" : "Edit the email"}
                </button>
              </div>
            </div>
            {/* Open until it is filled in. Uncontrolled after that, so typing never folds it away. */}
            <details open={detailsOpen}>
              <summary>{detailsOpen ? "Add your details to finish it" : "Your details"}</summary>
              <p className="small">Fill these in once and every email uses them. The AI never sees them.</p>
              <div className="fields">
                {FIELDS.map(([k, label, ph]) => (
                  <label key={k}>
                    {label}
                    <input type="text" value={details[k]} placeholder={ph} maxLength={80} autoComplete="off" onChange={(e) => p.onDetails({ ...details, [k]: e.target.value })} />
                  </label>
                ))}
              </div>
            </details>
            {!sent && (
              <>
                {blanks.length > 0 && <p className="small">Fill in the highlighted parts first: {blanks.map((x) => x.slice(1, -1).toLowerCase()).join(", ")}.</p>}
                <div className="cta-row">
                  {p.canSend && (
                    <button className="btn" disabled={blanks.length > 0 || !to || sending} onClick={() => void send()}>
                      {sending ? "Sending" : "Approve and send"}
                    </button>
                  )}
                  {!p.canSend && p.onConnect && (
                    <button
                      className="btn"
                      onClick={() => {
                        p.onSaveDraft(subject, body);
                        // Leaves for Google's page, so the draft must be saved first.
                        setTimeout(() => p.onConnect?.(), 50);
                      }}
                    >
                      Connect Gmail to send from here
                    </button>
                  )}
                  {/* With no address to send to, their contact form is the way in, so Copy leads. */}
                  {!to && (
                    <button className="btn" disabled={blanks.length > 0} onClick={copy}>
                      Copy for their contact form
                    </button>
                  )}
                  <button className={`btn${p.canSend || p.onConnect || !to ? " ghost" : ""}`} disabled={blanks.length > 0} onClick={() => approve(gmail(to, subject, body))}>
                    {p.canSend || p.onConnect || !to ? "Open in Gmail" : "Approve and open in Gmail"}
                  </button>
                  <button className="btn ghost" disabled={blanks.length > 0} onClick={() => approve(mailto(to, subject, body))}>
                    Other email app
                  </button>
                  {to && (
                    <button className="btn ghost" disabled={blanks.length > 0} onClick={copy}>
                      Copy
                    </button>
                  )}
                </div>
                {!to && c.coldOutreach && (
                  <p className="small">
                    We couldn&apos;t find an email address.{" "}
                    {site ? (
                      <>
                        Look for a contact form on{" "}
                        <a href={site} target="_blank" rel="noopener noreferrer">
                          their website
                        </a>
                        .
                      </>
                    ) : c.phone ? (
                      "Try calling and asking who to email."
                    ) : (
                      "Try stopping by in person."
                    )}
                  </p>
                )}
                {note && (
                  <p className="small" role="status">
                    {note}
                  </p>
                )}
                {opened && (
                  <div className="sentq">
                    <p>Did you send it?</p>
                    <button
                      className="btn sm"
                      onClick={() => {
                        p.onSent(subject, body);
                        p.onNext();
                      }}
                    >
                      Yes, I sent it
                    </button>
                    <button className="btn ghost sm" onClick={() => setOpened(false)}>
                      Not yet
                    </button>
                  </div>
                )}
              </>
            )}
            {p.queue && !last && (
              <button className="link skip" onClick={p.onNext}>
                Skip to the next one
              </button>
            )}
            {c.coldOutreach && (
              <p className="small">
                Under 18? Check with a parent or guardian before you email or visit.
                {p.inCalifornia && " In California you also need a work permit before you start, which you get through your school."}
              </p>
            )}
          </section>
        )}
      </div>
    </dialog>
  );
}
