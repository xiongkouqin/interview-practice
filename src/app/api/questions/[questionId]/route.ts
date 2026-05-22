import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import type { Question, QuestionState, QuestionWithState } from "@/types";

export async function GET(
  _request: NextRequest,
  { params }: { params: { questionId: string } }
) {
  const db = getDb();
  const questionId = parseInt(params.questionId, 10);

  if (isNaN(questionId)) {
    return NextResponse.json({ error: "Invalid question ID" }, { status: 400 });
  }

  const question = db
    .prepare("SELECT * FROM questions WHERE id = ?")
    .get(questionId) as Question | undefined;

  if (!question) {
    return NextResponse.json({ error: "Question not found" }, { status: 404 });
  }

  let state = db
    .prepare("SELECT * FROM question_state WHERE question_id = ?")
    .get(questionId) as QuestionState | undefined;

  // Lazy create state if it doesn't exist
  if (!state) {
    db.prepare(
      "INSERT INTO question_state (question_id) VALUES (?)"
    ).run(questionId);
    state = db
      .prepare("SELECT * FROM question_state WHERE question_id = ?")
      .get(questionId) as QuestionState;
  }

  return NextResponse.json({ question, state } as {
    question: QuestionWithState;
    state: QuestionState;
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { questionId: string } }
) {
  const db = getDb();
  const questionId = parseInt(params.questionId, 10);

  if (isNaN(questionId)) {
    return NextResponse.json({ error: "Invalid question ID" }, { status: 400 });
  }

  const { answerText } = await request.json();

  // Upsert question state
  const existing = db
    .prepare("SELECT id FROM question_state WHERE question_id = ?")
    .get(questionId);

  if (existing) {
    db.prepare(
      `UPDATE question_state
       SET last_answer_text = ?, is_answered = 1, updated_at = datetime('now')
       WHERE question_id = ?`
    ).run(answerText || null, questionId);
  } else {
    db.prepare(
      `INSERT INTO question_state (question_id, last_answer_text, is_answered)
       VALUES (?, ?, 1)`
    ).run(questionId, answerText || null);
  }

  const state = db
    .prepare("SELECT * FROM question_state WHERE question_id = ?")
    .get(questionId) as QuestionState;

  return NextResponse.json({ state });
}
