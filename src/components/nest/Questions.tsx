import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft, ArrowLeftRight, ArrowRight, Backpack, Banknote, BriefcaseBusiness, Building2,
  BusFront, CalendarDays, Car, CarFront, ChartNoAxesCombined, Check, Clock3, CodeXml,
  Compass, Ellipsis, GraduationCap, Heart, HeartPulse, House, Landmark, Laptop,
  LoaderCircle, LocateFixed, MapPin, MapPinned, Megaphone, Milestone, Palette, Pencil,
  Route, Search, ShoppingBag, Sun, University, Utensils, Wallet, Wrench, X, Zap,
  type LucideIcon,
} from "lucide-react";
import { QUESTIONS } from "@/lib/questions";
import type { Answers, GeoResult, LocationAnswer } from "@/lib/types";

const optionArt: Record<string, LucideIcon> = {
  5: House, 15: MapPinned, 30: Route, 50: Milestone,
  drive: Car, driven: CarFront, transit: BusFront, none: Laptop,
  marketing: Megaphone, ops: BriefcaseBusiness, eng: CodeXml, design: Palette, data: ChartNoAxesCombined,
  trades: Wrench, healthcare: HeartPulse, hospitality: Utensils, retail: ShoppingBag, other: Pencil,
  hs: Backpack, ug: University, grad: GraduationCap,
  onsite: Building2, hybrid: ArrowLeftRight, remote: Laptop,
  sum27: Sun, school: CalendarDays, asap: Zap, flex: Clock3,
  yes: Banknote, prefer: Wallet, no: Compass,
  commute: House, fit: Heart, pay: Landmark,
};

function QuestionRoute({ index }: { index: number }) {
  const q = QUESTIONS[index];
  const instruction = q.type === "many" ? (q.max ? `Pick up to ${q.max}` : "Pick one or more") : "";
  return (
    <div
      className="q-route"
      role="progressbar"
      aria-label="Questions"
      aria-valuemin={1}
      aria-valuemax={QUESTIONS.length}
      aria-valuenow={index + 1}
      aria-valuetext={`Question ${index + 1} of ${QUESTIONS.length}`}
    >
      <svg aria-hidden="true" viewBox="0 0 96 76">
        <path d="M11 64Q12 44 33 41L60 32Q81 31 87 64Z" fill="#344532"/>
        <path d="M58 30V18h6v17ZM30 43l16-16 16 16v23H30Z" fill="#ffe2ab"/>
        <path d="M62 42h13v24H62z" fill="#ce6a3d"/>
        <path d="M24 43 45 22h15l20 21H61L45 29 31 43Z" fill="var(--orange)"/>
        <path d="m24 43 21-21 22 21h-7L45 29 31 43Z" fill="var(--orange-text)"/>
        <path d="M36 46h6v8h-6zM50 47h7v19h-7z" fill="#32241d"/>
        <path d="M66 47h5v8h-5z" fill="#fff4b3"/>
        <circle cx="45" cy="38" r="2.7" fill="#bc5737"/>
        <path d="m7 60 9-16h-5l11-19 10 19h-4l8 16Z" fill="#a5ce49"/>
        <path d="m7 60 9-16h-5l11-19v35Z" fill="#628c41"/>
        <path d="M20 53h3v13h-3Z" fill="#596445"/>
        <path d="M65 66a7 7 0 0 1 12-5 8 8 0 0 1 15 5Z" fill="var(--lime)"/>
        <path d="M7 67h87" stroke="#667065" strokeWidth="3" strokeLinecap="round"/>
        <path d="M34 7q1 6 6 7-5 1-6 7-1-6-6-7 5-1 6-7ZM80 18q1 4 5 5-4 1-5 5-1-4-5-5 4-1 5-5Z" fill="var(--amber)"/>
      </svg>
      <div className="q-steps" aria-hidden="true">
        <b>{!instruction && "Question "}{index + 1} of {QUESTIONS.length}</b>
        {instruction && <span className="q-instruction">{instruction}</span>}
        <div className="q-track">
          {QUESTIONS.map(({ k }, i) => <span key={k} className={i <= index ? "passed" : ""} />)}
        </div>
      </div>
      <svg aria-hidden="true" viewBox="0 0 96 76">
        <path d="M24 9a10.5 10.5 0 1 0 9 16A12 12 0 0 1 24 9Z" fill="var(--amber)"/>
        <path d="M43 66V17h22v18h13v31Z" fill="#719188"/>
        <path d="M42 14h24v5H42ZM63 32h16v34H63Z" fill="#47685d"/>
        <path d="M48 24h5v6h-5zm8 0h5v6h-5zm0 11h5v6h-5zm11 3h6v7h-6Zm0 11h6v6h-6Z" fill="#ffe7a1"/>
        <path d="M16 36h37v30H16Z" fill="#98b7a5"/>
        <path d="M21 49h13v17H21zm18 0h9v11h-9Z" fill="#fff2bc"/>
        <path d="M27 49v17M21 54h13" stroke="#98b7a5" strokeWidth="1.5"/>
        <path d="M16 35h37l4 9H12Z" fill="var(--orange)"/>
        <path d="M22 35h7l-1 9h-9zm15 0h8l2 9h-9Z" fill="var(--ink)"/>
        <path d="M12 44h45v3H12Z" fill="#b53e1e"/>
        <path d="M79 48h3v18h-3z" fill="#627453"/>
        <path d="M72 45q7-29 16-2c9 20-21 20-16 2Z" fill="#a5ce49"/>
        <path d="M4 66a6 6 0 0 1 10-4 6 6 0 0 1 12 4ZM78 66a8 8 0 0 1 15 0Z" fill="var(--lime)"/>
        <path d="M2 67h92" stroke="#667065" strokeWidth="3" strokeLinecap="round"/>
        <path d="M79 7q1 6 6 7-5 1-6 7-1-6-6-7 5-1 6-7Z" fill="var(--amber)"/>
      </svg>
    </div>
  );
}

type NavigationProps = {
  onBack?: () => void;
  onNext: () => void;
  disabled: boolean;
  last: boolean;
};

function QuestionNav({ onBack, onNext, disabled, last }: NavigationProps) {
  return (
    <div className="q-nav">
      {onBack && (
        <button className="btn ghost" onClick={onBack}>
          <ArrowLeft size={19} aria-hidden="true" /> Back
        </button>
      )}
      <button className="btn" onClick={onNext} disabled={disabled}>
        {last ? "See my matches" : "Next"} <ArrowRight size={20} aria-hidden="true" />
      </button>
    </div>
  );
}

function PlaceName({ label }: { label: string }) {
  const comma = label.indexOf(", ");
  if (comma < 0) return <strong>{label}</strong>;
  return <span><strong>{label.slice(0, comma)}</strong><span className="q-region">{label.slice(comma)}</span></span>;
}

function CityPicker({ value, onPick, nav }: {
  value?: LocationAnswer;
  onPick: (location: LocationAnswer) => void;
  nav: NavigationProps;
}) {
  // A draft is never a location. Keep the saved point until a new choice is
  // confirmed, but don't let Next silently use it while a city is being edited.
  const [draft, setDraft] = useState<string | null>(null);
  const [results, setResults] = useState<GeoResult[] | null>(null);
  const [lookup, setLookup] = useState(false);
  const pendingEnter = useRef(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [error, setError] = useState("");
  const [locating, setLocating] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const mounted = useRef(false);
  const query = draft?.trim() ?? "";
  const places = results ?? [];
  const canLookup = !lookup && query.length >= 2 && results !== null;
  const count = places.length + Number(canLookup);
  const expanded = open && count > 0;
  const selected = draft === null && !locating ? value : undefined;
  const text = draft ?? (value && !value.exact ? value.label : "");
  const loading = query.length >= 2 && results === null && !error;

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (expanded && active >= 0) document.getElementById(`place-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [expanded, active]);

  function edit(next: string | null) {
    pendingEnter.current = false;
    setDraft(next);
    // A numbered address can be submitted immediately, without sending partial input.
    setResults(next && /\d/.test(next) ? [] : null);
    setLookup(false);
    setOpen(next !== null);
    setActive(-1);
    setError("");
  }

  function pick(g: GeoResult) {
    onPick({ lat: g.lat, lng: g.lng, label: g.label, exact: false, town: g.town, countryCode: g.countryCode });
    edit(null);
    input.current?.blur();
  }

  function searchAll() {
    setLookup(true);
    setResults(null);
    setActive(-1);
    setError("");
    setOpen(true);
    input.current?.focus();
  }

  // Enter often arrives before the suggestions, especially on a phone. Honor it
  // only for the same edit and never let a late response overwrite another choice.
  const showResults = useEffectEvent((matches: GeoResult[]) => {
    if (pendingEnter.current) {
      pendingEnter.current = false;
      if (matches[0]) return pick(matches[0]);
      if (!lookup) return searchAll();
    }
    setResults(matches);
    if (lookup && !matches.length) setError("No places found. Try adding the state or country.");
  });

  useEffect(() => {
    const term = draft?.trim() ?? "";
    if (term.length < 2 || (!lookup && /\d/.test(term))) return;
    const request = new AbortController();
    const delay = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: term, mode: lookup ? "lookup" : "suggest" });
        const response = await fetch(`/api/geocode?${params}`, { signal: request.signal });
        if (!response.ok) throw new Error();
        const data: { results: GeoResult[] } = await response.json();
        if (!request.signal.aborted) showResults(data.results);
      } catch {
        if (request.signal.aborted) return;
        pendingEnter.current = false;
        setError("Location search is unavailable. Please try again.");
      }
    }, lookup ? 0 : 150);
    return () => {
      clearTimeout(delay);
      request.abort();
    };
  }, [draft, lookup]);

  function locate() {
    edit(null);
    if (!navigator.geolocation) {
      setError("This browser can't share your location. Search for a city instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!mounted.current) return;
        setLocating(false);
        onPick({ lat: coords.latitude, lng: coords.longitude, label: "your current location", exact: true });
      },
      (e) => {
        if (!mounted.current) return;
        setLocating(false);
        setError(e.code === 1 ? "Location access is off. Search for a city instead." : "Couldn't get your location. Search for a city instead.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  function navigate(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Escape") {
      pendingEnter.current = false;
      if (open) setOpen(false);
      else edit(null);
    }
    if (e.key === "Enter" && open && (loading || expanded)) {
      e.preventDefault();
      const choice = places[Math.max(0, active)];
      if (choice) pick(choice);
      else if (canLookup) searchAll();
      else pendingEnter.current = true;
    } else if (count && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      const next = e.key === "ArrowUp" ? (active <= 0 ? count - 1 : active - 1) : (active + 1) % count;
      setOpen(true);
      setActive(next);
    }
  }

  return (
    <>
      <div className="citysearch">
        {loading ? <LoaderCircle className="q-spinner" size={22} aria-hidden="true" />
          : selected && !selected.exact ? <Check className="q-selected" size={22} aria-hidden="true" />
          : <Search size={22} aria-hidden="true" />}
        <input
          ref={input}
          role="combobox"
          aria-label="Search for a city or address"
          aria-expanded={expanded}
          aria-busy={loading}
          aria-controls="city-options"
          aria-autocomplete="list"
          aria-activedescendant={expanded && active !== -1 ? `place-${active}` : undefined}
          id="citysearch"
          type="text"
          autoComplete="off"
          enterKeyHint="search"
          maxLength={200}
          placeholder="Search for a city or address"
          value={text}
          disabled={locating}
          onChange={(e) => edit(e.target.value)}
          onFocus={(e) => {
            if (draft === null) e.target.select();
            setOpen(true);
          }}
          onBlur={() => {
            pendingEnter.current = false;
            setOpen(false);
          }}
          onKeyDown={navigate}
        />
        {(text || (draft !== null && value)) && (
          <button
            className="q-clear"
            aria-label={text ? "Clear search" : "Cancel city change"}
            disabled={locating}
            onClick={() => {
              edit(text ? "" : null);
              if (text) input.current?.focus();
            }}
          >
            <X size={19} aria-hidden="true" />
          </button>
        )}
        <ul id="city-options" aria-label="Places" role="listbox" hidden={!expanded}>
          {places.map((g, i) => (
            <li role="presentation" key={i}>
              <button
                id={`place-${i}`}
                role="option"
                aria-label={g.fullLabel}
                aria-selected={i === active}
                tabIndex={-1}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(g)}
              >
                <MapPin size={18} aria-hidden="true" />
                {g.fullLabel === g.label ? <PlaceName label={g.label} /> : g.fullLabel}
              </button>
            </li>
          ))}
          {canLookup && (
            <li role="presentation">
              <button
                id={`place-${places.length}`}
                role="option"
                aria-selected={active === places.length}
                tabIndex={-1}
                className="q-lookup"
                onMouseDown={(e) => e.preventDefault()}
                onClick={searchAll}
              >
                <Search size={18} aria-hidden="true" /> {/\d/.test(query) ? "Search this address" : "Search all places"}
              </button>
            </li>
          )}
        </ul>
      </div>
      <button className="q-locate" onClick={locate} disabled={locating} aria-pressed={!!selected?.exact}>
        {locating ? <LoaderCircle className="q-spinner" size={20} aria-hidden="true" /> : <LocateFixed size={20} aria-hidden="true" />}
        {locating ? "Finding your location" : selected?.exact ? "Using your current location" : "Use my current location"}
      </button>
      {error && <p className="q-message" role="status">{error}</p>}
      <span className="sr-only" role="status">
        {loading ? "Searching for places" : expanded ? `${count} options` : selected ? `Using ${selected.label}` : ""}
      </span>
      <QuestionNav {...nav} disabled={!selected} />
    </>
  );
}

export function Questions({ index, limit, answers, disabled, hint, onBack, onNext, onPick, onLocation, onOther }: {
  index: number;
  answers: Answers;
  limit?: ReactNode;
  disabled: boolean;
  hint: string;
  onBack: () => void;
  onNext: () => void;
  onPick: (key: string) => void;
  onLocation: (location: LocationAnswer) => void;
  onOther: (field: string) => void;
}) {
  const question = QUESTIONS[index];
  const choice = answers[question.k];
  const many = question.type === "many";
  const wide = (question.o?.length ?? 0) > 5;
  const nav = { onBack: index > 0 ? onBack : undefined, onNext, disabled, last: index === QUESTIONS.length - 1 };
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [index]);

  return (
    <main className="wrap app quiz">
      <QuestionRoute index={index} />
      <h1 ref={heading} tabIndex={-1}>
        <span className="sr-only">Question {index + 1} of {QUESTIONS.length}. </span>
        {question.t}
        {question.s && <span className="sr-only"> {question.s}</span>}
      </h1>
      <div className={wide ? "q-body q-body-wide" : "q-body"}>
        {question.type === "loc" ? (
          <CityPicker value={answers.loc} onPick={onLocation} nav={nav} />
        ) : (
          <>
            <div className={wide ? "opts two" : "opts"}>
              {question.o?.map(([key, label]) => {
                const selected = Array.isArray(choice) ? (choice as string[]).includes(key) : choice === key;
                const Icon = optionArt[key] ?? Ellipsis;
                return (
                  <button key={key} className={many ? "opt many" : "opt"} aria-pressed={selected} onClick={() => onPick(key)}>
                    <Icon className="q-symbol" size={23} aria-hidden="true" />
                    <span>{label}</span>
                    <span className="q-mark" aria-hidden="true">{selected && <Check size={15} strokeWidth={3} />}</span>
                  </button>
                );
              })}
            </div>
            {question.k === "role" && answers.role?.includes("other") && (
              <label className="other">
                What else interests you?
                <input
                  type="text"
                  placeholder="Photography, animals, journalism"
                  autoComplete="off"
                  maxLength={60}
                  value={answers.roleOther || ""}
                  onChange={(e) => onOther(e.target.value)}
                />
              </label>
            )}
            {nav.last && limit ? <><div className="q-nav"><button className="btn ghost" onClick={onBack}><ArrowLeft size={19} aria-hidden /> Back</button></div>{limit}</> : <QuestionNav {...nav} />}
          </>
        )}
        {hint && <p className="q-message" role="status">{hint}</p>}
      </div>
    </main>
  );
}
