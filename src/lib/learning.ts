import type { Learned, Pitch, ScoredListing } from "./types";

// Turns reported replies into ranking. Two signals:
// - this exact business: a yes here is the strongest thing the site can know, so it goes first;
// - this type of business: how often its kind says yes compared with all kinds.
// Both are pulled toward the average until there are enough reports (the PRIOR), so one reply
// cannot swing a whole category. With no reports at all, nothing moves.
const PRIOR = 4;
const MIN_TAG_REPORTS = 3;

export interface Ranked extends ScoredListing {
  base: number;
  yesHere: number;
  tagNote: string;
}

const FIT_POINTS: Record<Pitch["fit"], number> = { good: 12, possible: 2, long: -15 };

export function rankWithLearning(list: ScoredListing[], learned: Learned | null, pitches: Record<string, Pitch>): Ranked[] {
  const all = Object.values(learned?.tags ?? {}).reduce((a, t) => ({ yes: a.yes + t.yes, total: a.total + t.total }), { yes: 0, total: 0 });
  const average = all.total ? all.yes / all.total : 0;
  const reachable = (c: ScoredListing) => !c.coldOutreach || Boolean(c.websiteUrl || c.phone || c.contactEmail);

  return list
    .map((c) => {
      let points = 0;
      let tagNote = "";
      const here = learned?.biz[c.id];
      if (c.coldOutreach) {
        const tag = c.matchTag ? learned?.tags[c.matchTag] : undefined;
        if (tag && tag.total >= MIN_TAG_REPORTS) {
          const rate = (tag.yes + average * PRIOR) / (tag.total + PRIOR);
          points += Math.max(-10, Math.min(10, (rate - average) * 40));
          if (tag.yes > 0) tagNote = `${tag.yes} of ${tag.total} ${c.category.toLowerCase()} replies reported so far were a yes`;
        }
        if (here && !here.yes) points -= Math.min(15, here.total * 5);
        const p = pitches[c.id];
        if (p) points += FIT_POINTS[p.fit];
      }
      return { ...c, base: c.s, s: Math.max(1, Math.min(100, Math.round(c.s + points))), yesHere: here?.yes ?? 0, tagNote };
    })
    .sort((a, b) => Number(b.yesHere > 0) - Number(a.yesHere > 0) || Number(reachable(b)) - Number(reachable(a)) || b.s - a.s);
}
