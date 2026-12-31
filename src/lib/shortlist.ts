import type { Ranked } from "./learning";
import { FREE } from "./plan";
import type { ScoredListing } from "./types";

// A preview has no business ID, address, link, contact info, score or draft.
export type Preview = Pick<ScoredListing, "kind" | "company" | "title" | "category"> & {
  id: string;
  locked: true;
  sealed?: string;
  openTo?: "hs";
};
export type Result = Ranked | Preview;
export const isPreview = (row: Result): row is Preview => "locked" in row;
export const isFull = (row: Result): row is Ranked => !isPreview(row);

export function preview(c: Ranked, id: string, sealed?: string): Preview {
  return {
    locked: true, id, sealed, kind: c.kind, company: c.company,
    title: c.kind === "posted" ? c.title : "",
    category: c.kind === "posted" ? "" : c.category,
    openTo: c.openTo === "hs" ? "hs" : undefined,
  };
}

// Apply the same boundary to late eligibility updates and older saved, unmasked lists.
// It is global, before pagination, CSV, map points or any user-chosen sort order.
export function visibleRows(rows: Result[], pro: boolean, hs: boolean, remote: boolean): Result[] {
  const groups = [
    rows.filter(c => c.kind === "posted" && (!hs || c.openTo === "hs")),
    rows.filter(c => c.kind === "company"),
    ...(remote ? [] : [rows.filter(c => c.kind === "project")]),
  ];
  return groups.flat().map((c, i) => {
    if (isPreview(c)) return c;
    if (!pro && i >= FREE.results) return preview(c, `preview-${i}`);
    return c;
  });
}
