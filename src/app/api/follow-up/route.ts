import { askAi, brainErrorResponse, clip, dailyCaller, sameOrigin, tidy } from "@/lib/brain";

// Nest Pro: drafts one short follow-up to a pitch that got no reply. The student's own email is
// not sent here, only the business name and the project that was offered.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "forbidden" }, { status: 403 });
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const company = clip(b?.company, 120);
  if (!company) return Response.json({ error: "bad_request" }, { status: 400 });
  try {
    const out = await askAi<{ message: string }>({
      task: "followup",
      who: dailyCaller(req.headers),
      maxTokens: 200,
      schema: { type: "object", properties: { message: { type: "string" } }, required: ["message"] },
      messages: [
        {
          role: "system",
          content:
            'You write the middle of a polite follow-up email from a high school student to a local business that has not replied to their project idea. Return JSON {"message": "..."}: two or three short sentences, first person, under 55 words. Remind them of the idea in a few words, make it easy to say yes (offer a five minute call or a quick visit), and make it fine to say no. No greeting, no sign-off, no guilt, no invented facts, nothing about pay or working for free, no em dashes, no emoji.',
        },
        { role: "user", content: `Business: ${company}\nProject offered: ${clip(b?.offer, 420) || clip(b?.project, 90) || "helping out as a student intern"}` },
      ],
    });
    const message = tidy(out.message, 500);
    if (!message) throw new Error("empty");
    return Response.json({ message });
  } catch (err) {
    return brainErrorResponse(err);
  }
}
