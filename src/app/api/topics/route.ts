import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { TopicWithProgress } from "@/types";

export async function GET() {
  const db = getDb();

  const topics = db
    .prepare(
      `SELECT
        t.*,
        COUNT(qs.id) as answered_count
       FROM topics t
       LEFT JOIN questions q ON q.topic_id = t.id
       LEFT JOIN question_state qs ON qs.question_id = q.id AND qs.is_answered = 1
       GROUP BY t.id
       ORDER BY t.updated_at DESC`
    )
    .all() as (TopicWithProgress & { answered_count: number })[];

  return NextResponse.json(topics);
}
