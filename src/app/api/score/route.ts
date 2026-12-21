import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { scoreText } from "@/lib/scorer";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const b = body as {
    text?: string;
    hasImage?: boolean;
    hasVideo?: boolean;
    isThread?: boolean;
    hoursAgo?: number;
  };
  const text = (b.text ?? "").trim();
  if (text.length < 10) {
    return NextResponse.json({ error: "Post text must be at least 10 characters" }, { status: 400 });
  }
  if (text.length > 5000) {
    return NextResponse.json({ error: "Post text too long (max 5000 characters)" }, { status: 400 });
  }
  const input = {
    text,
    hasImage: Boolean(b.hasImage),
    hasVideo: Boolean(b.hasVideo),
    isThread: Boolean(b.isThread),
    hoursAgo: Number.isFinite(b.hoursAgo) ? Math.max(0, Number(b.hoursAgo)) : 0,
  };
  const result = scoreText(input);
  const db = getDb();
  const info = db
    .prepare(
      `INSERT INTO scores (text, has_image, has_video, is_thread, hours_ago, combo, virality, result_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      text,
      input.hasImage ? 1 : 0,
      input.hasVideo ? 1 : 0,
      input.isThread ? 1 : 0,
      input.hoursAgo,
      result.combo,
      result.virality,
      JSON.stringify(result),
    );
  return NextResponse.json({ id: info.lastInsertRowid, ...result });
}

export async function GET() {
  const db = getDb();
  const rows = db
    .prepare("SELECT id, text, virality, combo, created_at FROM scores ORDER BY id DESC LIMIT 20")
    .all();
  return NextResponse.json({ scores: rows });
}
