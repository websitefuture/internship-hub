// Anonymous activity records have their own namespace, separate from all page-view counts.
export const ACTIVITIES = {
  search_finished: "Searches finished",
  pitch_made: "Pitches made",
  unlock_clicked: "Unlock clicks",
  gmail_opened: "Gmail drafts opened",
} as const;
export type Activity = keyof typeof ACTIVITIES;
export const EVENT_PREFIX = "event:";
export type ActivityRecord = { at: string; visitor: string; event: Activity };
export const isActivity = (value: unknown): value is Activity => typeof value === "string" && Object.hasOwn(ACTIVITIES, value);
