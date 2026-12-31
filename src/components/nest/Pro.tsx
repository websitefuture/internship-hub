import { ArrowRight, Check, MailCheck, MapPinned, MessagesSquare } from "lucide-react";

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

export function Pro({ on, onToggle, onWide, onTracker, onPractice }: { on: boolean; onToggle: () => void; onWide: () => void; onTracker: () => void; onPractice: () => void }) {
  const parts = [
    { icon: MapPinned, color: "var(--sky)", text: "Search up to 2,000 nearby businesses for places to email.", action: "Run a wide search", go: onWide },
    { icon: MailCheck, color: "var(--lime)", text: "Draft a follow-up after five days without a reply. You decide when to send it.", action: "Open tracker", go: onTracker },
    { icon: MessagesSquare, color: "var(--orange)", text: "Practice five interview questions with AI feedback on each answer.", action: "Practice now", go: onPractice },
  ];
  return (
    <main className="wrap app narrow workspace">
      <header className="upgrade-intro">
        <PaperPlane />
        <div>
          <h1>Nest <span>Pro</span></h1>
          <p role="status">
            {on && <Check size={22} aria-hidden="true" />}
            {on ? "Active and free while we test it" : "Free while we test it"}
          </p>
          <p>No card required. We expect Pro to cost about $10 a month after testing.</p>
          <button className={on ? "btn ghost" : "btn"} onClick={onToggle}>
            {on ? "Turn off Nest Pro" : "Turn on Nest Pro"}
          </button>
        </div>
      </header>
      <ul className="upgrade-features" aria-label="Nest Pro features">
        {parts.map(({ icon: Icon, color, text, action, go }) => (
          <li key={action}>
            <Icon size={26} color={color} aria-hidden="true" />
            <p>{text}</p>
            {on && (
              <button className="workspace-link" onClick={go}>
                {action} <ArrowRight size={18} aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
      </ul>
      <p className="upgrade-free">Internship listings, basic search and email drafts stay free.</p>
    </main>
  );
}
