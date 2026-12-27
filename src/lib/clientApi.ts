import { load, save } from "./storage";
import type { Learned, Pitch, ReplyResult, ScoredListing } from "./types";

export class ApiError extends Error {}

async function post<T>(url: string, body: unknown): Promise<T> {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok || data.error) throw new ApiError(data.error ?? "failed");
  return data;
}

export const aiErrorText = (e: unknown): string =>
  e instanceof ApiError && e.message === "daily_limit"
    ? "The AI has used up its free allowance for today. It resets at midnight UTC."
    : e instanceof ApiError && e.message === "your_limit"
      ? "You've reached today's limit for this. It resets at midnight UTC."
      : "The AI didn't answer just then. Try again in a moment.";

export const fetchPitch = (c: ScoredListing, interests: string[], college: boolean, needSite = false) =>
  post<{ pitch: Pitch | null }>("/api/pitch", { id: c.id, company: c.company, category: c.category, websiteUrl: c.websiteUrl ?? "", interests, college, kind: c.kind === "company" ? "company" : "project", needSite }).then((r) => r.pitch);

export const sendEmail = (to: string, subject: string, body: string) => post<{ ok: boolean }>("/api/send", { to, subject, body });

export const fetchFollowUp = (company: string, project: string, offer: string) => post<{ message: string }>("/api/follow-up", { company, project, offer }).then((r) => r.message);

export interface InterviewStep {
  good: string;
  better: string;
  question: string;
  summary: string;
  done: boolean;
  total: number;
}
export const interviewStep = (b: { company: string; category: string; project: string; turns: { q: string; a: string }[] }) => post<InterviewStep>("/api/interview", b);

export const fetchLearned = (biz: string[]) => post<Learned>("/api/replies", { biz });

// A random id used only to keep one reply per business per browser. The server stores a hash.
function reporter(): string {
  let id = load<string>("reporter");
  if (!id) save("reporter", (id = crypto.randomUUID()));
  return id;
}
export const reportReply = (c: ScoredListing, result: ReplyResult | null) => post("/api/replies", { reporter: reporter(), report: { biz: c.id, tag: c.matchTag ?? "other", result } });
export const forgetReplies = () => (load<string>("reporter") ? post("/api/replies", { reporter: reporter(), forget: true }) : Promise.resolve());
