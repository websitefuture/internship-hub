"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight, ArrowUpRight, BriefcaseBusiness, Check, CheckCircle2, ChevronDown,
  Copy, Globe, LoaderCircle, Mail, PenLine, Phone, X,
} from "lucide-react";
import { aiErrorText, ApiError, sendEmail } from "@/lib/clientApi";
import { blanksIn, buildEmail, fill, gmail, mailto, type Details, type EmailContext } from "@/lib/email";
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
  const [address, setAddress] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [showMail, setShowMail] = useState(Boolean(c.coldOutreach || item || !c.url));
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
  const listedEmail = c.contactEmail || pitch?.email || "";
  const recipient = address ?? listedEmail;
  const to = recipient.trim();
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
    <dialog ref={ref} className="panel result-panel" aria-labelledby="panel-title" onClose={p.onClose} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <header className="panel-bar">
        {c.coldOutreach ? <Mail size={20} aria-hidden /> : <BriefcaseBusiness size={20} aria-hidden />}
        <span>
          {p.queue ? `Email ${p.queue[0]} of ${p.queue[1]}` : c.coldOutreach ? "Company outreach" : "Internship details"}
        </span>
        {!last && (
          <button className="panel-skip" onClick={p.onNext} aria-label="Skip to the next email">
            Skip <ArrowRight size={17} aria-hidden />
          </button>
        )}
        <button className="panel-close" onClick={() => ref.current?.close()} aria-label="Close">
          <X size={22} aria-hidden />
        </button>
      </header>
      <div className="panel-in">
        <h2 id="panel-title" tabIndex={-1}>{c.coldOutreach ? c.company : c.title}</h2>
        <p className="panel-meta">
          {[c.coldOutreach ? c.category : c.company, c.locationLabel, c.d !== null && `${c.d < 10 ? c.d.toFixed(1) : Math.round(c.d)} mi`].filter(Boolean).join(" · ")}
        </p>

        {c.coldOutreach && (site || c.phone || listedEmail || pitch?.careersUrl) && (
          <p className="contacts">
            {site && (
              <a href={site} target="_blank" rel="noopener noreferrer">
                <Globe size={16} aria-hidden /> Website
              </a>
            )}
            {pitch?.careersUrl && (
              <a href={pitch.careersUrl} target="_blank" rel="noopener noreferrer">
                <ArrowUpRight size={16} aria-hidden /> Jobs page
              </a>
            )}
            {c.phone && <a href={`tel:${c.phone}`}><Phone size={16} aria-hidden /> {c.phone}</a>}
            {listedEmail && <a href={`mailto:${listedEmail}`}><Mail size={16} aria-hidden /> {listedEmail}</a>}
          </p>
        )}
        {c.coldOutreach && (
          <section className="read" aria-live="polite">
            {p.loading ? (
              <p className="result-wait">
                <LoaderCircle className="result-spinner" size={18} aria-hidden />
                {site ? `Reading ${c.company}’s website` : "Preparing an email"}
              </p>
            ) : pitch ? (
              <>
                <p className="pitch-label">No posted opening</p>
                {c.kind === "project" && <p className="read-project">{pitch.project}</p>}
                <details>
                  <summary>Why this suggestion? <ChevronDown size={17} aria-hidden /></summary>
                  {c.kind !== "project" && <p className="read-project">{pitch.project}</p>}
                  {pitch.mentionsInterns && <p>Their website mentions interns.</p>}
                  <p><strong className={`fit ${pitch.fit}`}>{FIT_LABEL[pitch.fit]}. </strong>{pitch.reason}</p>
                  {pitch.quote ? (
                    <blockquote>
                      <p>&ldquo;{pitch.quote}&rdquo;</p>
                      <a href={pitch.quoteUrl} target="_blank" rel="noopener noreferrer">
                        See the source <ArrowUpRight size={16} aria-hidden />
                      </a>
                    </blockquote>
                  ) : (
                    <p>
                      {pitch.readSite
                        ? "We checked their site but couldn’t verify a quote for the email."
                        : `${site ? "We couldn’t read their website" : "There’s no website on record"}, so the suggestion is based on the type of business.`}
                    </p>
                  )}
                </details>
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

        {!c.coldOutreach && p.context.hs && c.openQuote && (
          <div className="panel-proof">
            <p><CheckCircle2 size={20} aria-hidden />Open to high schoolers</p>
            {c.openQuote !== c.title && <p>&ldquo;{c.openQuote}&rdquo;</p>}
          </div>
        )}
        {!c.coldOutreach && c.description && <p className="about">{c.description.slice(0, 420)}{c.description.length > 420 ? "..." : ""}</p>}
        {!c.coldOutreach && c.url && (
          <div className="cta-row panel-apply">
            <a className="btn" href={c.url} target="_blank" rel="noopener noreferrer">
              {c.source ? `Apply via ${c.source}` : "Open the listing"} <ArrowUpRight size={18} aria-hidden />
            </a>
            <button className="btn ghost" aria-expanded={showMail} onClick={() => setShowMail(!showMail)}>
              <Mail size={18} aria-hidden /> {showMail ? "Hide email" : item ? "View email" : "Ask a question"}
            </button>
          </div>
        )}

        {showMail && !p.loading && (
          <section className="mail">
            <div className="letter">
              <div className="panel-edit">
                <h3>{sent ? "Marked as sent" : c.coldOutreach && pitch && !edited ? "AI draft" : "Email draft"}</h3>
                <button className="panel-edit-btn" onClick={() => setEditing(!editing)}>
                  {editing ? <><Check size={16} aria-hidden /> Done editing</> : <><PenLine size={16} aria-hidden /> Edit email</>}
                </button>
              </div>
              {c.coldOutreach && (
                <label className="l-row">
                  <span>To</span>
                  <input type="text" inputMode="email" value={recipient} placeholder="Add an email address" onChange={(e) => setAddress(e.target.value)} />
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
            </div>
            {/* Open until it is filled in. Uncontrolled after that, so typing never folds it away. */}
            <details open={!sent && detailsOpen}>
              <summary>Your details <ChevronDown size={18} aria-hidden /></summary>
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
                {blanks.length > 0 && <p>Fill in the highlighted parts before sending.</p>}
                <div className="cta-row panel-send">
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
                      <Copy size={17} aria-hidden /> Copy email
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
                      <Copy size={17} aria-hidden /> Copy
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
            {c.coldOutreach && (
              <p className="small">
                Under 18? Check with a parent first.
                {p.inCalifornia && " In California you also need a work permit from your school before you start."}
              </p>
            )}
          </section>
        )}
      </div>
    </dialog>
  );
}
