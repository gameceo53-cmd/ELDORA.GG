import { NextResponse } from "next/server";
import { getGamesWithStats } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const games = await getGamesWithStats();
    return NextResponse.json({ games });
  } catch (err) {
    console.error("GET /api/games error:", err);
    return NextResponse.json({ error: "Failed to load games" }, { status: 500 });
  }
}
