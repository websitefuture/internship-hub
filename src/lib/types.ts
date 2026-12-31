export interface Company {
  n: string; // name
  c: string; // city
  lat: number | null; // null = fully remote
  lng: number | null;
  i: string; // industry
  e: string | null; // employee count estimate, unconfirmed for many
  m: number; // marketing/role-relevance score, 0-25
  g: number; // growth score, 0-15
  x: number; // contact reachability score, 0-15
  z: number; // unused in current scoring, kept for parity with source data
  hs: number; // explicitly welcomes high schoolers, truthy check, source data has some non-1 truthy values (e.g. 5)
  w: string | null; // website
  k: string; // one-line kicker / caveat
  desc: string; // description
}

export type RoleKey = "marketing" | "ops" | "eng" | "design" | "data" | "trades" | "healthcare" | "hospitality" | "retail";
// The role question's "Something else" option, kept out of RoleKey (which drives fixed
// keyword/OSM-tag lookups) since it carries no fixed category, only whatever free text the
// student types into roleOther.
export type RoleSelection = RoleKey | "other";
export type PriorityKey = "commute" | "fit" | "pay";

export interface LocationAnswer {
  lat: number;
  lng: number;
  label: string;
  exact: boolean;
  // The town and country, once known, so one search doesn't look them up over and over.
  town?: string;
  countryCode?: string;
}

export interface Answers {
  loc?: LocationAnswer;
  max?: string; // "5" | "15" | "30" | "50"
  how?: "drive" | "driven" | "transit" | "none";
  role?: RoleSelection[];
  roleOther?: string; // free text typed when "other" is selected in the role question
  stage?: "hs" | "ug" | "grad" | "other";
  mode?: "onsite" | "hybrid" | "remote";
  when?: "sum27" | "school" | "asap" | "flex";
  pay?: "yes" | "prefer" | "no";
  pri?: PriorityKey[];
}

export interface UserProfile {
  name: string;
  email: string;
  lat?: number;
  lng?: number;
}

export interface DriveTime {
  minutes: number | null;
  miles: number | null;
}

export type QuestionOption = [value: string, label: string, sub: string];

export interface Question {
  k: keyof Answers;
  t: string;
  s: string;
  type: "loc" | "one" | "many";
  o?: QuestionOption[];
  max?: number;
}

// A place returned by the free-text city search (geocoded via OpenStreetMap/Nominatim).
export interface GeoResult {
  label: string; // concise, e.g. "San Francisco, California"
  fullLabel: string; // concise for cities, detailed for an address in the picker
  lat: number;
  lng: number;
  countryCode: string; // ISO 3166-1 alpha-2, lowercase
  town: string; // the town it is in, even when the student typed a street address
}

// A single job/internship posting as returned by the live search API, before scoring.
export interface RawListing {
  id: string;
  title: string;
  company: string;
  locationLabel: string;
  lat: number | null;
  lng: number | null;
  description: string;
  category: string;
  url: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryIsPredicted: boolean;
  created: string | null;
  remoteGuess: "remote" | "hybrid" | "onsite";
  unpaidMentioned: boolean;
  contactEmail: string | null; // pulled from the listing text itself, when a listing includes one
  // Only set for high-school-stage searches: "confirmed" means the full posting was fetched
  // and doesn't require college/grad enrollment; "unverified" means the full page couldn't be
  // loaded to check (Adzuna's site occasionally blocks automated fetches), shown, not hidden,
  // but flagged so a student knows to double-check it themselves before applying.
  hsEligibility?: "confirmed" | "unverified";
  // Which part of the results this belongs to: a posted internship, a company in the student's
  // field to email, or a local business to pitch a small project to.
  kind?: "posted" | "company" | "project";
  // What the posting says about who may apply (lib/eligibility.ts).
  openTo?: "hs" | "any" | "adult" | "college" | "unknown";
  openQuote?: string; // the posting's own words saying high schoolers can apply
  fullText?: boolean; // the whole posting was read, so "any" can be trusted
  // High-school-stage results only: this is a real local business with no known opening,
  // suggested as a cold-outreach target (see src/lib/localBusinesses.ts), not a job listing.
  coldOutreach?: boolean;
  websiteUrl?: string | null;
  phone?: string | null;
  // High-school cold-outreach listings only: the raw OSM tag value that matched the search
  // (e.g. "hairdresser", "it", "architect"), used by scoring.ts to grade role fit by how
  // central that specific tag is to the requested role, instead of keyword-matching the
  // generated description (which mentions the searched role in every single result and so
  // can't distinguish one business from another).
  matchTag?: string | null;
  // When the source last confirmed this entry: the OpenStreetMap edit timestamp for a
  // cold-outreach business, so a student can see that an entry nobody has touched in years
  // is worth phoning before visiting. Some OSM records here date back to 2009.
  sourceUpdated?: string | null;
  // Cold-outreach listings only, straight from the OpenStreetMap record, for the drafted email
  // (which may only state facts the search returned): whether locationLabel is a real street
  // address rather than the town name used when the record has none.
  addressIsStreet?: boolean;
  // OpenStreetMap links it to a known brand, so it is part of a chain. Those hire through head
  // office and rarely answer a student, so they rank lower and the scout skips them.
  chain?: boolean;
  // Which provider this came from, shown on the result so a student can see that the app
  // searches several places and judge each listing by where it originated.
  source?: string;
}

export type LiveScoreParts = Record<"Commute" | "Role fit" | "Pay" | "Mode", number>;

export interface ScoredListing extends RawListing {
  d: number | null; // distance in miles from the searched location
  s: number; // total score 0-100
  parts: LiveScoreParts;
  best: [string, number];
  worst: [string, number];
}

// What the AI worked out about one business after reading its public website (lib/pitch.ts).
export type PitchFit = "good" | "possible" | "long";
export interface Pitch {
  fit: PitchFit;
  reason: string;
  project: string;
  subject: string;
  noticed: string; // empty unless `quote` was really found on the site
  offer: string;
  quote: string;
  quoteUrl: string;
  readSite: boolean;
  careersUrl?: string; // their own jobs or internships page, when they have one
  mentionsInterns?: boolean; // the word intern is on their site
  email: string; // a contact address linked on the business's own site, or ""
}

// How a business answered, as reported by the student. "none" is no reply.
export type ReplyResult = "yes" | "no" | "none";

// One business the student is working on. Kept in their browser, and with their account if they
// are signed in. `subject` and `body` are the student's own edited draft.
export interface TrackItem {
  listing: ScoredListing;
  subject: string;
  body: string;
  project?: string;
  offer?: string;
  status: "draft" | "sent" | ReplyResult;
  sentAt?: number;
  followUp?: string;
  followUpSentAt?: number;
  updatedAt: number;
}

export interface Tally {
  yes: number;
  total: number;
}
export interface Learned {
  tags: Record<string, Tally>;
  biz: Record<string, Tally>;
}
