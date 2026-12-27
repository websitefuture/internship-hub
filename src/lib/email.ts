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

export function buildEmail(c: ScoredListing, pitch: Pitch | null): { subject: string; body: string } {
  if (!c.coldOutreach) {
    return {
      subject: `Application: ${c.title}`,
      body: `Hi ${c.company} team,

My name is ${BLANK.name}, and I'm interested in the ${c.title} role near ${c.locationLabel}.

[One or two sentences on why you're a good fit]

I've attached my resume. Please let me know if you need anything else from me.

Thank you,
${BLANK.name}
${BLANK.contact}`,
    };
  }
  // Without an AI pitch the draft states only what the map record says: the name and street.
  const where = c.addressIsStreet ? ` at ${c.locationLabel}` : "";
  const hello = `I'm ${BLANK.name}, a ${BLANK.grade} student at ${BLANK.school}.`;
  const [first, offer] = pitch
    ? [[hello, pitch.noticed].filter(Boolean).join(" "), pitch.offer]
    : [`${hello} I came across ${c.company}${where}.`, "Could I help you with [one project you could do for them]?"];
  return {
    subject: pitch?.subject || `Student project idea for ${c.company}`,
    body: `Hi ${c.company} team,

${first}

${offer}

If that sounds useful, could we talk for five minutes? I'm free ${BLANK.free}, and I can come by in person.

Thank you,
${BLANK.name}
${BLANK.contact}`,
  };
}

export const mailto = (to: string, subject: string, body: string) => `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
export const gmail = (to: string, subject: string, body: string) =>
  `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
