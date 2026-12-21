import { NextResponse } from "next/server";
import { fetchFrontPage } from "@/lib/hn";

export async function GET() {
  try {
    const posts = await fetchFrontPage(30);
    return NextResponse.json({ posts, fetchedAt: new Date().toISOString() });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch trending posts" },
      { status: 502 },
    );
  }
}
