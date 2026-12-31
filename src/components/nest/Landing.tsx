import { useState } from "react";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, Check, ChevronRight, Mail, Plus, Store } from "lucide-react";
import { Owl, Spark, Wordmark } from "./Brand";
import town from "./neighborhood.webp";
import phoneTown from "./neighborhood-mobile.webp";
import map from "./commute.webp";
import "./landing.css";

interface Props {
  onStart: () => void;
  onPro: () => void;
  returning: boolean;
}

function NightSky() {
  // Each composition is already encoded for its screen. Fetch only the one we need.
  const { props } = getImageProps({ src: town, unoptimized: true, alt: "", loading: "eager", fetchPriority: "high" });
  return (
    <div className="night-sky" aria-hidden="true">
      <picture>
        <source media="(max-width: 640px)" srcSet={phoneTown.src} />
        <img {...props} alt="" />
      </picture>
      <div className="constellation">
        <Spark /><Spark /><Spark /><Spark /><Spark /><Spark />
      </div>
      <svg className="flight" viewBox="0 0 245 158" fill="none">
        <path d="M3 153c42-9 114-63 77-81-38-18-37 69 57 8l40-34" stroke="currentColor" strokeWidth="2.3" strokeDasharray="6 8" strokeLinecap="round" />
        <g transform="translate(155 8) rotate(-10 42 32)" stroke="#141f3c" strokeWidth="2.4" strokeLinejoin="round">
          <path d="M3 18 82 2 46 66 30 38 18 49 21 29Z" fill="#ffbb66" />
          <path d="m3 18 79-16-51 36 15 28L82 2 21 29Z" fill="#fff3d7"/>
          <path d="m21 29-3 20M32 38l-14 11" />
        </g>
      </svg>
    </div>
  );
}

const steps = [
  ["Set your commute", "Answer nine questions about school, your interests and how far you can travel."],
  ["See who’s hiring", "Posted internships come first. Then you’ll see companies to email and projects to pitch."],
  ["Reach out directly", "No listing? Edit a draft email for that company, send it yourself and track the reply."],
];

function Sample({ step, go }: { step: number; go: (step: number) => void }) {
  return (
    <div className="example" key={step}>
      {step === 0 ? (
        <figure className="route-map">
          <div className="postcard">
            <Image src={map} unoptimized alt="An illustrated route from home to the shops by the bay" />
            <svg aria-hidden="true" viewBox="0 0 600 400">
              <path d="M159 324C168 254 257 269 344 264C430 262 612 265 510 207Q451 178 466 140" fill="none" stroke="#142440" strokeWidth="7" strokeLinecap="round" strokeDasharray="2 16"/>
              <circle cx="159" cy="324" r="13" stroke="#fff4ce" strokeWidth="5" fill="#0b2343"/>
              <path d="M466 141c-9-9-30-30-30-50a30 30 0 1 1 60 0c0 20-21 41-30 50Z" fill="#ff7330" stroke="#fff4ce" strokeWidth="5" />
              <circle cx="466" cy="91" r="11" fill="#fff4ce" />
            </svg>
          </div>
          <figcaption>
            <button onClick={() => go(1)} aria-label="3 miles to the design studio. See example results">
              3 miles to the studio <ArrowRight aria-hidden="true" />
            </button>
          </figcaption>
        </figure>
      ) : step === 1 ? (
        <div className="sample-paper">
          <p className="hand-note">Example results</p>
          <div className="sample-row sample-post">
            <BriefcaseBusiness />
            <div><b>Summer design intern</b><span>Posted internship · 2 miles</span></div>
          </div>
          <button className="sample-row example-contact" onClick={() => go(2)}>
            <Mail />
            <span><b>Local design studio</b><span>See draft email · 3 miles</span></span>
            <ChevronRight aria-hidden="true" />
          </button>
          <div className="sample-row sample-shop">
            <Store />
            <div><b>Neighborhood bakery</b><span>Project idea · Design a menu</span></div>
          </div>
        </div>
      ) : (
        <div className="sample-paper draft-sample">
          <p className="hand-note">Example email</p>
          <b>Summer design internship</b>
          <p>Hi there,</p>
          <p>I’m a local high school student interested in graphic design. Does your studio take interns over the summer?</p>
          <p>I’d be happy to share a few posters I made for my school.</p>
          <span><Check size={16} /> Draft only</span>
        </div>
      )}
    </div>
  );
}

function Walkthrough() {
  const [step, setStep] = useState(0);
  return (
    <section className="wrap tour" id="how" tabIndex={-1} aria-labelledby="how-heading">
      <div className="tour-copy">
        <h2 id="how-heading">How it works</h2>
        {steps.map(([title, detail], i) => (
          <button key={title} className="step" aria-pressed={step === i} aria-controls="example"
            onClick={() => setStep(i)}>
            <span className="step-number">{i + 1}</span>
            <span>{title}{step === i && <span className="step-detail">{detail}</span>}</span>
            <ChevronRight aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="tour-stage" id="example" aria-live="polite">
        <Spark /><Spark />
        <Sample step={step} go={setStep} />
      </div>
    </section>
  );
}

const faq = [
  ["Can I apply in high school?", "Yes. Choose high school and we check each posting for wording that says you can apply, including age requirements. Open a listing to see the wording we found and check the employer’s full requirements."],
  ["What if there are no openings near me?", "You can still find companies in your field to ask about internships and small businesses you could pitch a project to. We list those separately from posted jobs."],
  ["Do I need an account?", "No. Continue as a guest to keep your answers, results and tracker on this browser. Sign in with Google to access them across devices."],
  ["Who sends the emails?", "You do. Edit the AI draft, open it in your email app and send it when you’re ready."],
  ["Is it free?", "Yes. Search, email drafts and the reply tracker are free. Nest Pro adds a wider business search, follow-ups and interview practice. It’s free during testing, with a planned price of about $10 a month."],
];

export function Landing({ onStart, onPro, returning }: Props) {
  const action = returning ? "See my matches" : "Get started for free";
  return (
    <main className="landing">
      <section className="skyline">
        <NightSky />
        <div className="intro wrap">
          <h1>
            Find internships{" "}
            <em>close to home.
              <svg viewBox="0 0 410 18" preserveAspectRatio="none" aria-hidden="true">
                <path d="M4 16C99-2 315-7 406 12c-84-4-236-8-402 4Z" fill="currentColor" />
              </svg>
            </em>
          </h1>
          <p>In high school or college? Find local openings and get help emailing companies in your field.</p>
          <button className="btn big start" onClick={onStart}>{action}<ArrowRight aria-hidden="true" /></button>
        </div>
      </section>
      <Walkthrough />
      <section className="wrap questions-list" id="faq" tabIndex={-1} aria-labelledby="faq-heading">
        <h2 id="faq-heading">Common questions</h2>
        {faq.map(([title, text], i) => (
          <details key={title} name="faq">
            <summary>{title}<Plus aria-hidden="true" /></summary>
            <p>{text}</p>
            {i === faq.length - 1 && <button className="link" onClick={onPro}>Explore Nest Pro</button>}
          </details>
        ))}
      </section>
      <section className="wrap last-stop">
        <div className="owl-signoff" aria-hidden="true"><Spark /><Owl size={78} /><Spark /></div>
        <h2>What’s near you?</h2>
        <button className="btn big start" onClick={onStart}>{action}<ArrowRight aria-hidden="true" /></button>
      </section>
      <footer className="foot">
        <div className="wrap foot-row">
          <Wordmark />
          <p>Not affiliated with the employers shown.</p>
          <nav aria-label="Footer">
            <button onClick={onPro}>Nest Pro</button>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}
