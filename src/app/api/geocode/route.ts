import { NextResponse } from "next/server";
import { searchPlaces } from "@/lib/geocode";

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const mode = params.get("mode");
  try {
    const results = await searchPlaces(
      params.get("q") ?? "",
      mode === "suggest" || mode === "lookup" ? mode : "auto",
    );
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ error: "Location search unavailable" }, { status: 502 });
  }
}
