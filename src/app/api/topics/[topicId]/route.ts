import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { QuestionWithState, QuestionState, Question } from "@/types";

interface QuestionRow extends Question {
  state_id: number | null;
  is_answered: number | null;
  last_answer_text: string | null;
  score: number | null;
  reason_not_full: string | null;
  attempts: number | null;
  last_practiced_at: string | null;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: { topicId: string } }
) {
  const db = getDb();
  const topicId = parseInt(params.topicId, 10);

  if (isNaN(topicId)) {
    return NextResponse.json({ error: "Invalid topic ID" }, { status: 400 });
  }

  const topic = db.prepare("SELECT * FROM topics WHERE id = ?").get(topicId);
  if (!topic) {
    return NextResponse.json({ error: "Topic not found" }, { status: 404 });
  }

  const questions = db
    .prepare(
      `SELECT q.*, qs.id as state_id, qs.is_answered, qs.last_answer_text,
              qs.score, qs.reason_not_full, qs.attempts, qs.last_practiced_at
       FROM questions q
       LEFT JOIN question_state qs ON qs.question_id = q.id
       WHERE q.topic_id = ?
       ORDER BY q.question_number ASC`
    )
    .all(topicId) as QuestionRow[];

  const questionsWithState = questions.map((q) => {
    const {
      state_id,
      is_answered,
      last_answer_text,
      score,
      reason_not_full,
      attempts,
      last_practiced_at,
      ...question
    } = q;

    const state: QuestionState | null = state_id
      ? {
          id: state_id,
          question_id: question.id,
          is_answered: is_answered ?? 0,
          last_answer_text,
          score,
          reason_not_full,
          attempts: attempts ?? 0,
          last_practiced_at,
          created_at: "",
          updated_at: "",
        }
      : null;

    return { ...question, state } as QuestionWithState;
  });

  return NextResponse.json({ topic, questions: questionsWithState });
}
