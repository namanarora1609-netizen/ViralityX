import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { TrackedPost } from "@/lib/hn";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const p = body as Partial<TrackedPost>;
  if (!p.sourceId || !p.title || !p.url) {
    return NextResponse.json({ error: "sourceId, title and url are required" }, { status: 400 });
  }
  const db = getDb();
  db.prepare(
    `INSERT INTO tracked (source, source_id, title, url, author, points, comments, virality, decomposition_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(source_id) DO UPDATE SET
       points = excluded.points,
       comments = excluded.comments,
       virality = excluded.virality,
       decomposition_json = excluded.decomposition_json,
       tracked_at = datetime('now')`,
  ).run(
    p.sourceId.startsWith("hn:") ? "hacker_news" : "external",
    p.sourceId,
    p.title,
    p.url,
    p.author ?? "unknown",
    p.points ?? 0,
    p.comments ?? 0,
    p.virality ?? 0,
    JSON.stringify(p.decomposition ?? []),
  );
  return NextResponse.json({ ok: true });
}

export async function GET() {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM tracked ORDER BY tracked_at DESC, virality DESC LIMIT 50")
    .all();
  return NextResponse.json({
    tracked: rows.map((r) => {
      const row = r as Record<string, unknown>;
      return {
        ...row,
        decomposition: JSON.parse((row.decomposition_json as string) ?? "[]"),
      };
    }),
  });
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !/^\d+$/.test(id)) {
    return NextResponse.json({ error: "id query param required" }, { status: 400 });
  }
  const db = getDb();
  db.prepare("DELETE FROM tracked WHERE id = ?").run(Number(id));
  return NextResponse.json({ ok: true });
}
