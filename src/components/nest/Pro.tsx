import { Check } from "./Brand";

export function Pro({ on, onToggle, onWide, onTracker, onPractice }: { on: boolean; onToggle: () => void; onWide: () => void; onTracker: () => void; onPractice: () => void }) {
  const parts: [string, string, string, () => void][] = [
    ["Looks through 10x more businesses", "Up to 2,000 places per search instead of 200, and up to 600 on your list instead of 60.", "Run a wide search", onWide],
    ["Follows up when they don't reply", "Five days after you send a pitch, it writes a short follow-up for you to approve. Nothing sends by itself.", "Open the tracker", onTracker],
    ["Runs mock interviews", "Five questions from an AI playing the owner of the place you pitched, with coaching on every answer.", "Practice now", onPractice],
  ];
  return (
    <main className="wrap app narrow">
      <header className="app-head pro-head">
        <div>
          <h1>Nest Pro</h1>
          <p className="serif">An AI sidekick for your entire search.</p>
        </div>
      </header>
      <div className="pro-box">
        <p className="pro-price">
          <b>$0</b> while we test it
        </p>
        <p>The planned price is about $10 a month. We don&apos;t take payments yet, so there&apos;s no card to enter and nothing will be charged.</p>
        <button className={`btn ${on ? "ghost" : "lime"}`} onClick={onToggle}>
          {on ? "Turn off Nest Pro" : "Turn on Nest Pro"}
        </button>
        <p className="small" role="status">
          {on ? "Nest Pro is on." : ""}
        </p>
      </div>
      <ul className="pro-list">
        {parts.map(([t, d, cta, go]) => (
          <li key={t}>
            <Check />
            <div>
              <h2>{t}</h2>
              <p>{d}</p>
              {on && (
                <button className="link" onClick={go}>
                  {cta}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="small">Finding nearby businesses and getting an AI-written pitch for each one stays free.</p>
    </main>
  );
}
