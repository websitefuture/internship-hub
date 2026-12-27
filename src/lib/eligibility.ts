// What a posting says about who may apply, read from its title and text. Most internships ask for
// a college student and say so; a high schooler should see that before opening the listing, not
// after filling in the form.
const POSTGRAD = /\b(mba|ph\.?d|doctoral|master'?s|grad(uate)? (student|intern|level)|j\.?d\.?|pharmd|pharmac(y|ist) intern|intern[^.]{0,12}\bgrad\b|post-?grad\w*)\b/i;
// A current high schooler, in a posting's words. "High school diploma" is not one: that asks for
// someone who has already finished.
const HS_PERSON = /\b(high[- ]?school(ers?| (students?|sophomores?|juniors?|seniors?|interns?|internships?|applicants?|candidates?|youth))|(sophomores?|juniors?|seniors?|students?|enrolled|enrollment|attending|currently) (currently )?(enrolled |attending )?(in|at) (a |an )?(local |accredited )?high[- ]?school|high[- ]?school (or|and|\/) (college|university|undergraduate)( \w+)? (students?|interns?|juniors?|seniors?)|teens|teenagers?)\b/i;
// Said as being allowed in, not just mentioned.
const LET_IN = /\b(open to|welcom\w*|eligib\w*|must be|should be|you are|you're|we are (looking|seeking)|looking for|seeking|accept\w*|consider\w*|appl(y|ies|icants?|ications?)|candidates?|requirements?|qualifi\w*|current(ly)?|ideal for|perfect for|great for|designed for|available (to|for)|opportunit\w* for|internships? for|program for|invit\w*|encourag\w*|rising|paid|who can|high[- ]?school (interns?|internships?))\b/i;
// The work is about high schoolers, or they are told no.
const NOT_IN = /\b(mentor\w*|teach\w*|tutor\w*|coach\w*|instruct\w*|supervis\w*|serv(e|es|ing)|support(s|ing)? (high|teen|our)|work(s|ing)? (closely )?with|recruit\w*|outreach|curricul\w*|chaperon\w*|not (open|available|eligible|accept\w*|consider\w*|able|currently)|no high|cannot|can't|unable|ineligible|graduates?|complet(ed|ion)|work permits?|proof of|diploma|ged|equivalent|years? (of )?(experience|teaching))\b/i;
const YOUNG_AGE = /\b((at least|minimum age( is| of|:)?|must be|ages?|aged)( at least| a minimum of)? 1[4-7]\b(?! (months?|weeks?|days?|hours?))|1[4-7] years (old|of age)|1[4-7] (or|and) (older|over|up)\b)/i;
const FINISHED = /\b(high[- ]?school (diploma|degree|graduates?|education)|diploma|ged)\b/i;
const HS_TITLE = /\bhigh[- ]?school(er)?s?( (student|junior|senior|summer|paid))*[ -]+(intern|internship|interns|internships|apprentice\w*)\b|\b(intern|internship|interns|internships)\b[^a-z]*(for )?\(?(current |rising )?high[- ]?school(ers?| students?)?\)?\s*$/i;
const COLLEGE = /\b(undergrad\w*|college (students?|juniors?|seniors?|sophomores?|credit)|university students?|bachelor'?s?|associate'?s degree|degree[- ]seeking|((are|currently|must be) (a )?(student|enrolled)|pursuing|working toward|enrolled in|completion of)[^.]{0,60}(degree|college|university|program)|accredited (college|university)|current(ly)? enrolled|gpa|rising (sophomore|junior|senior)s?(?! in high)|majoring in|working towards|recent (college )?grad\w*|graduating (in |between |by )?(spring|summer|fall|winter|december|may|june|20\d\d)|year in school|(current )?students? (in|of|studying) (a |an )?(communications|journalism|marketing|business|engineering|computer|design|finance))\b/i;

// The parts of a long posting that say who may apply, with enough around them to read.
export const WHO_LINES = /.{0,90}\b(degree|enrolled|students?|bachelor\w*|master'?s|college|university|undergrad\w*|graduat\w*|high[- ]?school\w*|teens?|teenagers?|gpa|years of age|1[4-7] years|(?:least|age|be) 1[4-7]|18 years|age 1\d|ages 1\d|1[4-8]\+|rising (?:sophomore|junior|senior)s?|majoring|BS|BA|BFA|BBA|PhD)\b.{0,110}/gi;
// Case matters here: "BS or MS in Computer Science", but not "ms" or "ba".
const DEGREE = /\b(BS|BA|BSc|B\.S|B\.A|BBA|BFA|PhD)\b/;
const ADULT = /\b(18 years|18\+|18 or older|age 18|ages 18)\b/i;

// "For current and former interns only" is not an opening for anyone new.
export const returningOnly = (title: string) => /\breturning\b|\bformer\b[^.]*\bonly\b/i.test(title);

export const postgradOnly = (title: string, text: string) => POSTGRAD.test(title) || (/\b(mba|ph\.?d|master'?s) (student|candidate|program)/i.test(text) && !/bachelor|undergrad/i.test(text));

const MUST_BE_18 = /\b((at least|minimum age( is| of|:)?|must be|be)( at least)? (18|21)\b|(18|21)\+|(18|21)( years( of age| old)?)? (or|and) (older|over|up)\b)/i;

// The posting's own words saying a high schooler can apply, or null. Saying nothing counts as no
// (owner's rule), so this only ever returns something the student can be shown.
export function highSchoolProof(title: string, text: string): string | null {
  const all = `${title}. ${text}`;
  if (MUST_BE_18.test(all)) return null;
  if (HS_TITLE.test(title)) return title;
  const lines = text.split(/(?<=[.!?;])\s+(?=\S)|\s\.\.\.\s|\s[•·●▪]\s|\n+/).map((l) => l.trim()).filter(Boolean);
  const said = lines.find((l) => HS_PERSON.test(l) && LET_IN.test(l) && !NOT_IN.test(l));
  // An age under 18 says so too, unless the posting also wants a diploma or a college student.
  const aged = said ?? (FINISHED.test(all) || COLLEGE.test(all) || DEGREE.test(all) ? undefined : lines.find((l) => YOUNG_AGE.test(l) && !NOT_IN.test(l)));
  if (!aged) return null;
  if (aged.length <= 220) return aged;
  // A posting without full stops can be one long line: keep the part that says it.
  const at = Math.max(0, aged.search(said ? HS_PERSON : YOUNG_AGE) - 90);
  return aged.slice(at, at + 220).replace(at ? /^\S*\s/ : /^/, "").replace(/\s\S*$/, "");
}

export function openTo(title: string, text: string, full = false): "hs" | "any" | "adult" | "college" | "unknown" {
  if (highSchoolProof(title, text)) return "hs";
  const all = `${title}. ${text}`;
  return COLLEGE.test(all) || DEGREE.test(all) ? "college" : ADULT.test(all) ? "adult" : full ? "any" : "unknown";
}
