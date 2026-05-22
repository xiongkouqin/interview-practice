import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getAnthropicClient } from "@/lib/anthropic";
import { EVALUATION_SYSTEM_PROMPT, buildEvaluationPrompt } from "@/lib/prompts";
import type { Question } from "@/types";

export async function POST(
  request: NextRequest,
  { params }: { params: { questionId: string } }
) {
  const questionId = parseInt(params.questionId, 10);

  if (isNaN(questionId)) {
    return NextResponse.json({ error: "Invalid question ID" }, { status: 400 });
  }

  const db = getDb();
  const question = db
    .prepare("SELECT * FROM questions WHERE id = ?")
    .get(questionId) as Question | undefined;

  if (!question) {
    return NextResponse.json({ error: "Question not found" }, { status: 404 });
  }

  const { answerText } = await request.json();

  if (!answerText || !answerText.trim()) {
    return NextResponse.json(
      { error: "请先输入你的回答" },
      { status: 400 }
    );
  }

  const client = getAnthropicClient();

  if (!client) {
    return NextResponse.json(
      { error: "AI 服务未配置，请在 .env.local 中设置 ANTHROPIC_API_KEY" },
      { status: 503 }
    );
  }

  try {
    const userMessage = buildEvaluationPrompt(
      question.question_text,
      question.standard_answer,
      answerText
    );

    const stream = await client.messages.create({
      model: "deepseek-v4-flash",
      max_tokens: 1024,
      system: EVALUATION_SYSTEM_PROMPT,
      messages: [{ role: "user", content: userMessage }],
      stream: true,
    });

    // Collect the full response
    let fullText = "";
    for await (const event of stream) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        fullText += event.delta.text;
      }
    }

    // Parse the JSON from the response
    let evaluation;
    try {
      const jsonMatch = fullText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        evaluation = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch {
      return NextResponse.json(
        { error: "AI 评估解析失败，请重试" },
        { status: 500 }
      );
    }

    // Update question state in database
    const existing = db
      .prepare("SELECT id FROM question_state WHERE question_id = ?")
      .get(questionId);

    if (existing) {
      db.prepare(
        `UPDATE question_state
         SET last_answer_text = ?, score = ?, reason_not_full = ?,
             attempts = attempts + 1, is_answered = 1,
             last_practiced_at = datetime('now'), updated_at = datetime('now')
         WHERE question_id = ?`
      ).run(
        answerText,
        evaluation.score,
        evaluation.reasonNotFull || null,
        questionId
      );
    } else {
      db.prepare(
        `INSERT INTO question_state
         (question_id, last_answer_text, score, reason_not_full, attempts, is_answered, last_practiced_at)
         VALUES (?, ?, ?, ?, 1, 1, datetime('now'))`
      ).run(
        questionId,
        answerText,
        evaluation.score,
        evaluation.reasonNotFull || null
      );
    }

    return NextResponse.json({
      score: evaluation.score,
      reasonNotFull: evaluation.reasonNotFull || "",
      feedback: evaluation.feedback || "",
    });
  } catch (error) {
    console.error("Evaluation error:", error);
    return NextResponse.json(
      { error: "AI 评估请求失败，请检查 API Key 是否正确" },
      { status: 500 }
    );
  }
}
