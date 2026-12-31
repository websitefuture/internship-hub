import type { ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, LockKeyholeOpen } from "lucide-react";
import { FREE, resetDate, type Allowance } from "@/lib/plan";

function PaperPlane() {
  return (
    <svg className="upgrade-plane" aria-hidden="true" viewBox="0 0 260 168" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 131c35 17 71 3 72-22 1-22-26-20-26-1 0 22 34 35 81-4" stroke="var(--sky)" strokeDasharray="5 8" strokeWidth="2.5" />
      <path d="M84 67 229 22l-49 116-31-33-23 15-3-36Z" fill="var(--orange)" />
      <path d="m123 84 106-62-94 70-9 28Z" fill="var(--fold-shade)" />
      <path d="m135 92 14 13-23 15Z" fill="var(--orange-text)" />
      <path d="m84 67 145-45-106 62Z" fill="var(--ink)" />
      <path d="m135 92 94-70-49 116Z" fill="var(--orange)" />
      <path d="m229 22-49 116-45-46 94-70L123 84 84 67 229 22Z" stroke="var(--fold-highlight)" strokeWidth="2" />
      <path d="M66 20q2 15 15 16-13 2-15 16-2-14-15-16 13-1 15-16ZM225 110q2 10 11 11-9 2-11 12-1-10-10-12 9-1 10-11Z" fill="var(--lime)" />
      <path d="m131 20 4 7 5-7-5-7ZM28 70l4 6 4-6-4-7ZM91 149l3 5 3-5-3-5Z" fill="var(--ink)" />
    </svg>
  );
}

export function UnlockButton({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  return (
    <button className="btn lime unlock-button" disabled={disabled} onClick={onClick}>
      <LockKeyholeOpen aria-hidden size={18} /> Unlock with Nest Pro
    </button>
  );
}

export function UnlockOffer({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  return (
    <div className="unlock-offer">
      <details>
        <summary>Free while testing <ChevronDown size={17} aria-hidden /></summary>
        <p>Nest Pro is free now. The planned price is $5/month.</p>
        <PlanTable />
      </details>
      <UnlockButton onClick={onClick} disabled={disabled} />
    </div>
  );
}

export function Limit({ kind, month, children }: { kind: Allowance; month: string; children: ReactNode }) {
  return (
    <div className="plan-limit">
      <p role="status">You’ve used your {FREE[kind]} free {kind === "search" ? "searches" : "AI pitches"}. They reset on {resetDate(month)} at midnight UTC.</p>
      {children}
    </div>
  );
}

export function PlanTable() {
  const rows = [
    ["Searches per month", FREE.search, "More"],
    ["Full results", "Top 5", "All"],
    ["AI pitches per month", FREE.pitch, "More"],
    ["Businesses scanned", "200", "2,000"],
    ["Follow-ups", "None", "After 5 days"],
    ["Mock interviews", "No", "Yes"],
  ];
  return (
    <table className="plan-table" aria-label="Compare Free and Nest Pro">
      <thead><tr><th scope="col">Plan</th><th scope="col">Free</th><th scope="col">Nest Pro</th></tr></thead>
      <tbody>
        {rows.map(([name, free, pro]) => <tr key={name}>
          <th scope="row">{name}</th><td>{free}</td><td>{pro}</td>
        </tr>)}
      </tbody>
    </table>
  );
}

export function Pro({ on, disabled, onToggle, onWide, onTracker, onPractice }: {
  on: boolean; disabled: boolean; onToggle: () => void; onWide: () => void; onTracker: () => void; onPractice: () => void;
}) {
  return (
    <main className="wrap app narrow workspace plans">
      <header className="upgrade-intro">
        <PaperPlane />
        <div>
          <h1>Nest <span>Pro</span></h1>
          <p role="status">
            {on && <Check size={22} aria-hidden />}
            {on ? "Active · Free while testing" : "Free while testing"}
          </p>
          <p>$5/month after testing. No card required.</p>
          {on ? <button className="btn" onClick={onWide}>Run a wide search <ArrowRight aria-hidden size={18} /></button>
            : <UnlockButton disabled={disabled} onClick={onToggle} />}
        </div>
      </header>
      <PlanTable />
      {on && (
        <div className="plan-actions">
          <button className="workspace-link" onClick={onTracker}>Open tracker <ArrowRight size={17} aria-hidden /></button>
          <button className="workspace-link" onClick={onPractice}>Practice now <ArrowRight size={17} aria-hidden /></button>
          <button className="link" disabled={disabled} onClick={onToggle}>Turn off Nest Pro</button>
        </div>
      )}
    </main>
  );
}
