import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ChevronDown, CircleUserRound, Menu, X } from "lucide-react";
import { Wordmark } from "./Brand";

export type View = "landing" | "auth" | "q" | "res" | "track" | "practice" | "pro";

interface Props {
  view: View;
  inApp: boolean;
  signedIn: boolean;
  guest: boolean;
  due: number;
  start: () => void;
  go: (view: View) => void;
  signOut: () => void;
}

function jump(e: MouseEvent<HTMLAnchorElement>) {
  // Keep anchors out of the questionnaire's history entries.
  const section = document.getElementById(e.currentTarget.hash.slice(1));
  if (!section || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  section.focus({ preventScroll: true });
  section.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
}

export function Header({ view, inApp, signedIn, guest, due, start, go, signOut }: Props) {
  const [menu, setMenu] = useState<"nav" | "account" | "clear" | null>(null);
  const bar = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const profile = useRef<HTMLButtonElement>(null);
  const landing = view === "landing";
  const tabs: [View, string][] = [
    ["res", "Matches"],
    ["track", due ? `Tracker (${due})` : "Tracker"],
    ["practice", "Practice"],
    ["pro", "Nest Pro"],
  ];

  useEffect(() => {
    if (!menu) return;
    const outside = (event: Event) => {
      if (!bar.current?.contains(event.target as Node)) setMenu(null);
    };
    const close = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      (menu === "nav" ? toggle : profile).current?.focus();
      setMenu(null);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", close);
    };
  }, [menu]);

  const navigate = (to: View) => {
    setMenu(null);
    if (to === "res") start();
    else go(to);
  };
  return (
    <header className={`bar${landing ? " home-bar" : ""}${inApp ? " app-bar" : ""}`} ref={bar}>
      <div className="wrap">
        <button className="brand" onClick={() => navigate("landing")} aria-label="Internship Nest home">
          <Wordmark />
        </button>
        {landing && !inApp && (
          <button type="button" className="menu-toggle" ref={toggle} aria-expanded={menu === "nav"} aria-label="Menu"
            aria-controls="main-navigation" onClick={() => setMenu(menu === "nav" ? null : "nav")}>
            {menu === "nav" ? <X /> : <Menu />}
          </button>
        )}
        {(landing || inApp) && (
          <nav aria-label="Main" id="main-navigation" className={inApp ? "tabs" : "home-nav"} data-open={menu === "nav"}
            onClick={() => setMenu(null)}>
            {inApp ? tabs.map(([to, label]) => (
              <button key={to} aria-current={view === to ? "page" : undefined} onClick={() => navigate(to)}>{label}</button>
            )) : (
              <>
                <a href="#how" onClick={jump}>How it works</a>
                <button onClick={() => navigate("pro")}>Nest Pro</button>
                <a href="#faq" onClick={jump}>FAQ</a>
              </>
            )}
          </nav>
        )}
        <div className="account">
          {guest || signedIn ? (
            <>
              <button className="who" ref={profile} onClick={() => setMenu(menu === "account" || menu === "clear" ? null : "account")}
                aria-label={signedIn ? "Account" : "Guest options"} aria-expanded={menu === "account" || menu === "clear"}>
                <CircleUserRound size={21} aria-hidden="true" />
                <span>{signedIn ? "Account" : "Guest"}</span>
                <ChevronDown size={15} aria-hidden="true" />
              </button>
              {menu === "account" && (
                <div className="account-pop">
                  {!signedIn && <button onClick={() => navigate("auth")}>Sign in</button>}
                  <button onClick={() => { if (signedIn) { setMenu(null); signOut(); } else setMenu("clear"); }}>
                    {signedIn ? "Sign out" : "Clear my data"}
                  </button>
                </div>
              )}
              {menu === "clear" && (
                <div className="account-pop">
                  <p>Clear your answers, results and tracker from this browser?</p>
                  <button className="green" onClick={() => setMenu(null)}>Keep my data</button>
                  <button className="red" onClick={() => { setMenu(null); signOut(); }}>Yes, clear it</button>
                </div>
              )}
            </>
          ) : view !== "auth" ? (
            <button className="who" onClick={() => navigate("auth")}>Sign in</button>
          ) : <button className="who" onClick={() => navigate("landing")}>Home</button>}
        </div>
      </div>
    </header>
  );
}
