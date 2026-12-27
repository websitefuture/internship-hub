import type { Pitch, ScoredListing } from "./types";

// The student's own details, kept only in this browser and dropped into drafts here. They are
// never sent to the site's server or to the AI.
export interface Details {
  name: string;
  grade: string;
  school: string;
  contact: string;
  free: string;
}
export const NO_DETAILS: Details = { name: "", grade: "", school: "", contact: "", free: "" };

const BLANK: Record<keyof Details, string> = {
  name: "[Your name]",
  grade: "[grade]",
  school: "[Your school]",
  contact: "[Your phone or email]",
  free: "[days and times you're free]",
};

export function fill(text: string, d: Details): string {
  let out = text;
  for (const k of Object.keys(BLANK) as (keyof Details)[]) if (d[k].trim()) out = out.split(BLANK[k]).join(d[k].trim());
  return out;
}

export const blanksIn = (text: string): string[] => Array.from(new Set(text.match(/\[[^\]\n]{2,120}\]/g) ?? []));

// What the email needs from the nine answers.
export interface EmailContext {
  hs: boolean;
  field: string; // "marketing"
  when: string; // "for summer 2027", or ""
}

export function buildEmail(c: ScoredListing, pitch: Pitch | null, ctx: EmailContext): { subject: string; body: string } {
  const hello = `I'm ${BLANK.name}, ${ctx.hs ? `a ${BLANK.grade} student` : "a student"} at ${BLANK.school}`;
  const bye = `Thank you,\n${BLANK.name}\n${BLANK.contact}`;
  const when = ctx.when ? ` ${ctx.when}` : "";
  if (!c.coldOutreach) {
    const ask =
      ctx.hs && c.openTo !== "hs"
        ? `Would you consider a high school student for it? If not, is there a smaller way I could help or learn from your team${when}?`
        : "Is it still open, and is there anything you'd like to see besides the application?";
    return {
      subject: `Question about your ${c.title} opening`,
      body: `Hi ${c.company} team,

${hello}. I saw your posting for the ${c.title} role${c.locationLabel ? ` in ${c.locationLabel}` : ""}.

I'm interested in it because [one sentence on why this role].

${ask}

${bye}`,
    };
  }
  // Without an AI pitch the draft states only what the map record says: the name and street.
  const where = c.addressIsStreet ? ` at ${c.locationLabel}` : "";
  if (c.kind === "company") {
    return {
      subject: pitch?.subject || "Internship question from a student",
      body: `Hi ${c.company} team,

${hello}, and I want to learn ${ctx.field} by working with people who do it. ${pitch?.noticed || `I came across ${c.company}${where}.`}

Do you take ${ctx.hs ? "high school " : ""}interns, or would you consider one${when}? ${pitch?.offer ?? "I could help with [one or two things you could do]."}

If it's possible, could we talk for ten minutes? I'm free ${BLANK.free}.

${bye}`,
    };
  }
  const [first, offer] = pitch
    ? [[`${hello}.`, pitch.noticed].filter(Boolean).join(" "), pitch.offer]
    : [`${hello}. I came across ${c.company}${where}.`, "Could I help you with [one project you could do for them]?"];
  return {
    subject: pitch?.subject || `Student project idea for ${c.company}`,
    body: `Hi ${c.company} team,

${first}

${offer}

If that sounds useful, could we talk for five minutes? I'm free ${BLANK.free}, and I can come by in person.

${bye}`,
  };
}

export const mailto = (to: string, subject: string, body: string) => `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
export const gmail = (to: string, subject: string, body: string) =>
  `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
