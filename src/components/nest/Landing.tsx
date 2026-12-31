import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, Check, ChevronRight, Mail, Plus, Store } from "lucide-react";
import { Pin, Spark, Wordmark } from "./Brand";
import { CommuteMap } from "./CommuteMap";
import { Neighborhood } from "./Neighborhood";
import "./landing.css";

interface Props {
  onStart: () => void;
  onPro: () => void;
  returning: boolean;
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
          <CommuteMap />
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

function Walkthrough({ step, go }: { step: number; go: (step: number) => void }) {
  return (
    <section className="wrap tour" id="how" tabIndex={-1} aria-labelledby="how-heading">
      <div className="tour-copy">
        <h2 id="how-heading">How it works</h2>
        {steps.map(([title, detail], i) => (
          <button key={title} className="step" aria-pressed={step === i} aria-controls="example"
            onClick={() => go(i)}>
            <span className="step-number">{i + 1}</span>
            <span>{title}{step === i && <span className="step-detail">{detail}</span>}</span>
            <ChevronRight aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="tour-stage" id="example" aria-live="polite">
        <Spark /><Spark />
        <Sample step={step} go={go} />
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
  const [step, setStep] = useState(0);
  const action = returning ? "See my matches" : "Get started for free";
  const showExample = () => {
    setStep(1);
    const tour = document.getElementById("how");
    tour?.focus({ preventScroll: true });
    tour?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  return (
    <main className="landing">
      <section className="home-intro">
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
        <Neighborhood onExample={showExample} />
      </section>
      <Walkthrough step={step} go={setStep} />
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
        <div className="pin-signoff" aria-hidden="true"><Spark /><Pin size={65} /><Spark /></div>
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
