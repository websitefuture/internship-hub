import Link from "next/link";
import { Check, Pin, Underlined } from "./Brand";

export function Landing({ onStart, onPro }: { onStart: () => void; onPro: () => void }) {
  return (
    <main>
      <section className="wrap hero">
        <div className="hero-text">
          <h1>
            Internships you can actually <em>get to.</em>
          </h1>
          <p className="lede">
            Most places that would take a high schooler never post a job. Internship Nest finds businesses you can
            actually get to, reads their websites, and writes each one a project pitch.
          </p>
          <div className="cta-row">
            <button className="btn big" onClick={onStart}>
              Find places near me
            </button>
            <span className="small">Free. No account needed.</span>
          </div>
        </div>

        <figure className="demo">
          <figcaption>Example</figcaption>
          <div className="demo-site">
            <p className="serif">A bakery&apos;s website says</p>
            <p className="demo-quote">
              New cakes <Underlined>every Friday.</Underlined>
            </p>
          </div>
          <div className="demo-mail">
            <dl>
              <div>
                <dt>To</dt>
                <dd>Bakery owner</dd>
              </div>
              <div>
                <dt>Subject</dt>
                <dd>Friday cake videos</dd>
              </div>
            </dl>
            <p>Could I film a short Reel of your Friday cakes and track how many people ask about ordering?</p>
            <p className="serif red">Draft saved. Nothing sent.</p>
          </div>
        </figure>
      </section>

      <section className="wrap how">
        <h2>A bakery won&apos;t list a job for a 15-year-old. It might say yes to one with a plan.</h2>
        <ol>
          <li>
            <div>
              <h3>Say where you are and what you like</h3>
              <p>Nine quick questions: how far you can go, how you get there, what you want to work on.</p>
            </div>
            <div className="spec">
              <p className="spec-line">
                <span>How would you get there?</span>
                <b>Someone drives me</b>
              </p>
              <p className="spec-line">
                <span>How far?</span>
                <b>Under 5 miles</b>
              </p>
            </div>
          </li>
          <li>
            <div>
              <h3>AI reads each business&apos;s website</h3>
              <p>It predicts whether the place could use a high schooler, and for what. It shows you the line it found.</p>
            </div>
            <div className="spec">
              <p className="fit good">Good chance</p>
              <p className="spec-big">A weekly Reel of the Friday cakes</p>
            </div>
          </li>
          <li>
            <div>
              <h3>You approve every email</h3>
              <p>Change anything you like. It opens in your own email, and nothing sends until you press send.</p>
            </div>
            <div className="spec">
              <p className="serif red">Draft saved. Nothing sent.</p>
              <span className="btn sm" aria-hidden="true">
                Approve and open in email
              </span>
            </div>
          </li>
          <li>
            <div>
              <h3>Replies teach it who says yes</h3>
              <p>Tell it how each place answered. Businesses that say yes to students move to the top for everyone.</p>
            </div>
            <div className="spec">
              <p className="spec-line">
                <span>Coffee shop</span>
                <b className="dim">No reply</b>
              </p>
              <p className="spec-line">
                <span>Bookstore</span>
                <b className="dim">No reply</b>
              </p>
              <p className="spec-line">
                <span>Bakery</span>
                <b className="yes">Yes</b>
              </p>
            </div>
          </li>
        </ol>
        <p className="small how-note">
          In college or already graduated? You get live internship listings instead, ranked by distance, fit and pay.
        </p>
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

export const FREE_FEATURES = ["Businesses and listings near you, ranked", "AI reads each business's website", "An AI-written pitch for each one", "A tracker for every reply"];
export const PRO_FEATURES = ["Looks through 10x more businesses", "Writes a follow-up when they don't reply", "Mock interviews that coach your answers"];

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
