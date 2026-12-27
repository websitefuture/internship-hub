"use client";

import { useEffect, useRef, useState } from "react";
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
  const end = useRef<HTMLDivElement>(null);
  const chosen = choices.find((c) => c.id === pick);
  const place = chosen ?? { company: custom.trim(), category: "", project: "" };
  const started = Boolean(question || turns.length);

  useEffect(() => {
    if (started) end.current?.scrollIntoView({ block: "nearest" });
  }, [started, question, summary]);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  async function step(next: Turn[]) {
    setBusy(true);
    setErr("");
    try {
      const r = await interviewStep({ company: place.company, category: place.category, project: place.project, turns: next.map(({ q, a }) => ({ q, a })) });
      setTurns(next.map((t, i) => (i === next.length - 1 ? { ...t, good: r.good, better: r.better } : t)));
      setQuestion(r.question);
      setSummary(r.summary);
      setAnswer("");
      if (voice && r.question) speak(r.question);
    } catch (e) {
      setErr(aiErrorText(e));
    } finally {
      setBusy(false);
    }
  }
  function reset() {
    setTurns([]);
    setQuestion("");
    setSummary("");
    setAnswer("");
    setErr("");
  }

  return (
    <main className="wrap app narrow">
      <header className="app-head">
        <div>
          <h1>Mock interview</h1>
          <p>Five questions from an AI playing the owner, with coaching after each answer. Nothing you type is saved.</p>
        </div>
        {started && (
          <button className="btn ghost sm" onClick={reset}>
            Start over
          </button>
        )}
      </header>

      {!pro ? (
        <div className="empty">
          <p>Mock interviews are part of Nest Pro, which is free while we test it.</p>
          <button className="btn" onClick={onPro}>
            See Nest Pro
          </button>
        </div>
      ) : !started ? (
        <form
          className="p-start"
          onSubmit={(e) => {
            e.preventDefault();
            if (place.company) void step([]);
          }}
        >
          {choices.length > 0 && (
            <label>
              Who are you meeting?
              <select value={pick} onChange={(e) => setPick(e.target.value)}>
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
              Name of the place
              <input type="text" value={custom} maxLength={80} placeholder="Corner Bakery" onChange={(e) => setCustom(e.target.value)} />
            </label>
          )}
          <button className="btn" disabled={busy || !place.company}>
            {busy ? "Getting ready" : "Start the interview"}
          </button>
          {err && (
            <p className="small red" role="alert">
              {err}
            </p>
          )}
        </form>
      ) : (
        <div className="talk">
          {turns.map((t, i) => (
            <article key={i}>
              <p className="q">{t.q}</p>
              <p className="a">{t.a}</p>
              {(t.good || t.better) && (
                <div className="coach">
                  {t.good && <p>{t.good}</p>}
                  {t.better && (
                    <p>
                      <b>Try this:</b> {t.better}
                    </p>
                  )}
                </div>
              )}
            </article>
          ))}
          {summary ? (
            <article className="wrapup" aria-live="polite">
              <h2>How it went</h2>
              <p>{summary}</p>
              <button className="btn" onClick={reset}>
                Go again
              </button>
            </article>
          ) : question ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (answer.trim() && !busy) void step([...turns, { q: question, a: answer.trim(), good: "", better: "" }]);
              }}
            >
              <p className="small">
                Question {turns.length + 1} of 5
                <button type="button" className="link" aria-pressed={voice} onClick={() => (setVoice(!voice), voice ? window.speechSynthesis?.cancel() : speak(question))}>
                  {voice ? "Stop reading aloud" : "Read aloud"}
                </button>
              </p>
              <label className="q" htmlFor="answer" aria-live="polite">
                {question}
              </label>
              <textarea id="answer" rows={5} value={answer} maxLength={1500} placeholder="Answer like you'd say it out loud" onChange={(e) => setAnswer(e.target.value)} />
              <button className="btn" disabled={busy || !answer.trim()}>
                {busy ? "Listening" : "Answer"}
              </button>
              {err && (
                <p className="small red" role="alert">
                  {err}
                </p>
              )}
            </form>
          ) : null}
          <div ref={end} />
        </div>
      )}
    </main>
  );
}
