import Link from "next/link";
import { Check, Pin } from "./Brand";

export function Landing({ onStart, onPro }: { onStart: () => void; onPro: () => void }) {
  return (
    <main>
      <section className="wrap hero">
        <div className="hero-text">
          <h1>
            Internships you can actually <em>get to.</em>
          </h1>
          <p className="lede">
            Answer nine quick questions. You get real internships near you first, then companies in your field, each
            with an email ready to go.
          </p>
          <div className="cta-row">
            <button className="btn big" onClick={onStart}>
              Find internships near me
            </button>
            <span className="small">Free. No account needed.</span>
          </div>
        </div>

        <figure className="demo">
          <figcaption>Example: a student who picked marketing</figcaption>
          <ol className="trio">
            <li>
              <p className="kind">Internship</p>
              <b>Summer marketing intern</b>
              <p>3.0 miles away</p>
              <p className="open hs">Open to high schoolers</p>
            </li>
            <li>
              <p className="kind">Company to email</p>
              <b>An ad agency downtown</b>
              <p>&ldquo;Do you take high school interns, or would you consider one for summer 2027?&rdquo;</p>
            </li>
            <li>
              <p className="kind">Small business to help</p>
              <b>A bakery on your street</b>
              <p>&ldquo;Could I film a short Reel of your Friday cakes?&rdquo;</p>
            </li>
          </ol>
        </figure>
      </section>

      <section className="wrap how">
        <h2>Posted internships first. Then the places that never post.</h2>
        <ol>
          <li>
            <div>
              <h3>Answer nine quick questions</h3>
              <p>Where you are, how far you can go, how you get there, what you want to work on. That&apos;s the whole search.</p>
            </div>
            <div className="spec">
              <p className="spec-line">
                <span>What do you want to work on?</span>
                <b>Marketing</b>
              </p>
              <p className="spec-line">
                <span>How would you get there?</span>
                <b>Someone drives me</b>
              </p>
              <p className="spec-line">
                <span>How far?</span>
                <b>Up to 15 miles</b>
              </p>
            </div>
          </li>
          <li>
            <div>
              <h3>See real internships first</h3>
              <p>Live postings in your field, by real distance. In high school? Each one says whether it asks for college students.</p>
            </div>
            <div className="spec">
              <p className="spec-line">
                <span>Marketing intern</span>
                <b className="yes">Open to high schoolers</b>
              </p>
              <p className="spec-line">
                <span>Brand intern</span>
                <b className="dim">Asks for college students</b>
              </p>
            </div>
          </li>
          <li>
            <div>
              <h3>Email the companies that didn&apos;t post</h3>
              <p>AI reads the websites of companies in your field, picks out something real, and asks about an internship. It does the same for small businesses that could use one project.</p>
            </div>
            <div className="spec">
              <p className="fit good">Good chance</p>
              <p className="spec-big">Helping with restaurant clients&apos; social posts</p>
            </div>
          </li>
          <li>
            <div>
              <h3>Approve it, send it, track it</h3>
              <p>Change anything you like. Nothing sends until you press send. Tell it who said yes, and those places move up for everyone.</p>
            </div>
            <div className="spec">
              <p className="serif red">Draft saved. Nothing sent.</p>
              <span className="btn sm" aria-hidden="true">
                Approve and open in Gmail
              </span>
            </div>
          </li>
        </ol>
      </section>

      <Plans onStart={onStart} onPro={onPro} />

      <footer className="foot">
        <div className="wrap foot-row">
          <span className="brand">
            <Pin size={20} /> Internship Nest
          </span>
          <p>Not affiliated with any business or employer shown. Listings and businesses are pulled live and not vetted by us.</p>
          <nav aria-label="Legal">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}

export const FREE_FEATURES = ["Live internships near you, ranked", "Companies in your field to email", "AI-written emails from each website", "A tracker for every reply"];
export const PRO_FEATURES = ["Looks through 10x more places to email", "Writes a follow-up when they don't reply", "Mock interviews that coach your answers"];

export function Plans({ onStart, onPro }: { onStart: () => void; onPro: () => void }) {
  return (
    <section className="wrap plans">
      <div className="plan">
        <h2>Free</h2>
        <p className="serif">Everything you need to start.</p>
        <ul>
          {FREE_FEATURES.map((f) => (
            <li key={f}>
              <Check /> {f}
            </li>
          ))}
        </ul>
        <button className="btn ghost" onClick={onStart}>
          Get started
        </button>
      </div>
      <div className="plan pro">
        <h2>Nest Pro</h2>
        <p className="serif">An AI sidekick for your entire search.</p>
        <ul>
          {PRO_FEATURES.map((f) => (
            <li key={f}>
              <Check /> {f}
            </li>
          ))}
        </ul>
        <p className="price">
          <b>Free while we test it.</b> Planned price: about $10 a month. No card asked for.
        </p>
        <button className="btn lime" onClick={onPro}>
          See Nest Pro
        </button>
      </div>
    </section>
  );
}
