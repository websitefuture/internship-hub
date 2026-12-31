"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, Lightbulb, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { aiErrorText, interviewStep } from "@/lib/clientApi";
import type { TrackItem } from "@/lib/types";

interface Turn {
  q: string;
  a: string;
  good: string;
  better: string;
}

function speak(text: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
}

function Conversation() {
  return (
    <svg className="workspace-art" aria-hidden="true" viewBox="0 0 212 146" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 91q11-1 12-13 2 12 12 13-10 2-12 13-1-11-12-13ZM158 25q11-2 13-16 1 14 13 16-12 1-13 15-2-14-13-15Z" fill="var(--lime)" />
      <path d="m58 120 4 7 4-7-4-7ZM190 66l4 6 4-6-4-6Z" fill="var(--ink)" />
      <g transform="rotate(-6 81 60)">
        <path d="M32 42q0-22 23-22h57q23 0 23 22v21q0 22-23 22H76l-21 15V85Q32 85 32 63Z" fill="var(--sky)" />
        <path d="M54 43h53M54 59h30" stroke="color-mix(in srgb, var(--sky) 28%, var(--paper))" strokeWidth="6" />
      </g>
      <g transform="rotate(6 132 86)">
        <path d="M87 77q0-22 23-22h45q23 0 23 22v16q0 22-23 22v15l-20-15h-25q-23 0-23-22Z" fill="var(--orange)" stroke="var(--paper)" strokeWidth="5" />
        <path d="M114 85h.1M132 85h.1M150 85h.1" stroke="var(--on-orange)" strokeWidth="9" />
      </g>
    </svg>
  );
}

function Coaching({ turn }: { turn: Turn }) {
  if (!turn.good && !turn.better) return null;
  return (
    <div className="interview-coach" role="note" aria-label="Interview feedback">
      <Lightbulb size={22} color="var(--lime)" aria-hidden="true" />
      <div>
        {turn.good && <p>{turn.good}</p>}
        {turn.better && <p>{turn.better}</p>}
      </div>
    </div>
  );
}

export function Practice({ items, startId, pro, onPro }: { items: TrackItem[]; startId: string; pro: boolean; onPro: () => void }) {
  const choices = items.map((t) => ({ id: t.listing.id, company: t.listing.company, category: t.listing.category, project: t.project ?? (t.listing.coldOutreach ? "" : t.listing.title) }));
  const [pick, setPick] = useState(startId || choices[0]?.id || "");
  const [custom, setCustom] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [voice, setVoice] = useState(false);
  const current = useRef<HTMLDivElement>(null);
  const chosen = choices.find((c) => c.id === pick);
  const place = chosen ?? { company: custom.trim(), category: "", project: "" };
  const started = Boolean(question || turns.length);

  useEffect(() => {
    if (!started) return;
    current.current?.focus({ preventScroll: true });
    current.current?.scrollIntoView({ block: "start" });
  }, [started, turns.length]);
  useEffect(() => {
    if (!voice || !question) return;
    speak(question);
    return () => window.speechSynthesis?.cancel();
  }, [voice, question]);

  async function step(next: Turn[]) {
    setBusy(true);
    setErr("");
    try {
      const r = await interviewStep({ company: place.company, category: place.category, project: place.project, turns: next.map(({ q, a }) => ({ q, a })) });
      setTurns(next.map((t, i) => (i === next.length - 1 ? { ...t, good: r.good, better: r.better } : t)));
      setQuestion(r.question);
      setSummary(r.summary || (r.done ? "You finished all five questions. Review your answers and feedback below." : ""));
      setAnswer("");
    } catch (e) {
      setErr(aiErrorText(e));
    } finally {
      setBusy(false);
    }
  }
  function reset() {
    setVoice(false);
    setTurns([]);
    setQuestion("");
    setSummary("");
    setAnswer("");
    setErr("");
    window.scrollTo(0, 0);
  }

  if (!started) {
    return (
      <main className="wrap app narrow workspace">
        <div className="workspace-intro">
          <Conversation />
          <h1>Mock interview</h1>
          <p>Practice five questions with AI feedback after each answer. We don’t save your answers.</p>
          {!pro ? (
            <button className="btn" onClick={onPro}>
              Try Nest Pro for free <ArrowRight size={20} aria-hidden="true" />
            </button>
          ) : (
            <form
              className="interview-start"
              onSubmit={(e) => {
                e.preventDefault();
                if (place.company && !busy) void step([]);
              }}
            >
              {choices.length > 0 && (
                <label>
                  Who are you meeting?
                  <select value={pick} disabled={busy} onChange={(e) => setPick(e.target.value)}>
                    {choices.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.company}
                      </option>
                    ))}
                    <option value="">Somewhere else</option>
                  </select>
                </label>
              )}
              {!chosen && (
                <label>
                  Company name
                  <input type="text" value={custom} disabled={busy} maxLength={80} placeholder="Corner Bakery" onChange={(e) => setCustom(e.target.value)} />
                </label>
              )}
              <button className="btn" disabled={busy || !place.company}>
                {busy ? "Getting ready…" : "Start interview"} <ArrowRight size={20} aria-hidden="true" />
              </button>
              {err && <p className="red" role="alert">{err}</p>}
            </form>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="wrap app narrow workspace">
      <header className="workspace-head">
        <h1>Mock interview</h1>
        {!summary && (
          <button className="workspace-link" disabled={busy} onClick={reset}>
            <RotateCcw size={18} aria-hidden="true" /> Start over
          </button>
        )}
      </header>
      <div className="interview-session" ref={current} tabIndex={-1}>
        <div aria-live="polite">
          {turns.length > 0 && <Coaching turn={turns[turns.length - 1]} />}
        </div>
        {summary ? (
          <article className="interview-final" aria-live="polite">
            <h2>How it went</h2>
            <p>{summary}</p>
            <button className="btn" onClick={reset}>
              <RotateCcw size={18} aria-hidden="true" /> Practice again
            </button>
          </article>
        ) : (
          <form
            className="interview-question"
            onSubmit={(e) => {
              e.preventDefault();
              if (answer.trim() && !busy) void step([...turns, { q: question, a: answer.trim(), good: "", better: "" }]);
            }}
          >
            <div className="interview-meta">
              <span>Question {turns.length + 1} of 5</span>
              {typeof window !== "undefined" && "speechSynthesis" in window && (
                <button
                  type="button"
                  className="workspace-link"
                  aria-pressed={voice}
                  onClick={() => setVoice(!voice)}
                >
                  {voice ? <VolumeX size={20} aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}
                  {voice ? "Stop reading" : "Read aloud"}
                </button>
              )}
            </div>
            <label htmlFor="answer" aria-live="polite">{question}</label>
            <textarea id="answer" rows={5} readOnly={busy} value={answer} maxLength={1500} placeholder="Answer as you would out loud" onChange={(e) => setAnswer(e.target.value)} />
            <button className="btn" disabled={busy || !answer.trim()}>
              {busy ? "Reviewing…" : "Submit answer"} <ArrowRight size={20} aria-hidden="true" />
            </button>
            {err && <p className="red" role="alert">{err}</p>}
          </form>
        )}
        {turns.length > 0 && (
          <details className="interview-history">
            <summary>
              Review my answers <ChevronDown size={20} aria-hidden="true" />
            </summary>
            {turns.map((t, i) => (
              <article key={i}>
                <h2>{t.q}</h2>
                <p>{t.a}</p>
                <Coaching turn={t} />
              </article>
            ))}
          </details>
        )}
      </div>
    </main>
  );
}
