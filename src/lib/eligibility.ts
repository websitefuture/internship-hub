// What a posting says about who may apply, read from its title and text. Most internships ask for
// a college student and say so; a high schooler should see that before opening the listing, not
// after filling in the form.
const POSTGRAD = /\b(mba|ph\.?d|doctoral|master'?s|grad(uate)? (student|intern|level)|j\.?d\.?|pharmd|pharmac(y|ist) intern|intern[^.]{0,12}\bgrad\b|post-?grad\w*)\b/i;
const HIGH_SCHOOL = /\b(high school (students?|juniors?|seniors?|interns?|internships?)|rising (juniors?|seniors?) in high school|teens?\b[^.]{0,30}(intern|appl|welcome)|ages? 1[4-7]\b|1[4-7]\+|(at least|minimum age(?: of)?) 1[4-7]\b)/i;
const COLLEGE = /\b(undergrad\w*|college (students?|juniors?|seniors?|sophomores?|credit)|university students?|bachelor'?s?|associate'?s degree|degree[- ]seeking|((are|currently|must be) (a )?(student|enrolled)|pursuing|working toward|enrolled in|completion of)[^.]{0,60}(degree|college|university|program)|accredited (college|university)|current(ly)? enrolled|gpa|rising (sophomore|junior|senior)s?(?! in high)|majoring in|working towards|recent (college )?grad\w*|graduating (in |between |by )?(spring|summer|fall|winter|december|may|june|20\d\d)|year in school|(current )?students? (in|of|studying) (a |an )?(communications|journalism|marketing|business|engineering|computer|design|finance))\b/i;

// The parts of a long posting that say who may apply, with enough around them to read.
export const WHO_LINES = /.{0,90}\b(degree|enrolled|students?|bachelor\w*|master'?s|college|university|undergrad\w*|graduat\w*|high school|teens?|gpa|years of age|18 years|age 1\d|ages 1\d|1[4-8]\+|rising (?:sophomore|junior|senior)s?|majoring|BS|BA|BFA|BBA|PhD)\b.{0,110}/gi;
// Case matters here: "BS or MS in Computer Science", but not "ms" or "ba".
const DEGREE = /\b(BS|BA|BSc|B\.S|B\.A|BBA|BFA|PhD)\b/;
const ADULT = /\b(18 years|18\+|18 or older|age 18|ages 18)\b/i;

// "For current and former interns only" is not an opening for anyone new.
export const returningOnly = (title: string) => /\breturning\b|\bformer\b[^.]*\bonly\b/i.test(title);

export const postgradOnly = (title: string, text: string) => POSTGRAD.test(title) || (/\b(mba|ph\.?d|master'?s) (student|candidate|program)/i.test(text) && !/bachelor|undergrad/i.test(text));

export function openTo(title: string, text: string, full = false): "hs" | "any" | "adult" | "college" | "unknown" {
  const all = `${title}. ${text}`;
  // "High school diploma" is a requirement for someone who has finished school, so it is not read
  // as open to a student who hasn't.
  if (HIGH_SCHOOL.test(all)) return "hs";
  return COLLEGE.test(all) || DEGREE.test(all) ? "college" : ADULT.test(all) ? "adult" : full ? "any" : "unknown";
}
