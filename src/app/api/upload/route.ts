import { NextRequest, NextResponse } from "next/server";
import { parseMhtml, findHtmlPart } from "@/lib/mhtml-parser";
import { extractQuestions, aiExtractQuestions } from "@/lib/question-extractor";
import { getDb } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "请上传文件" }, { status: 400 });
    }

    if (!file.name.endsWith(".mhtml") && !file.name.endsWith(".mht")) {
      return NextResponse.json(
        { error: "请上传 .mhtml 文件" },
        { status: 400 }
      );
    }

    // Parse MHTML
    const buffer = Buffer.from(await file.arrayBuffer());
    const parts = parseMhtml(buffer);
    const htmlPart = findHtmlPart(parts);

    if (!htmlPart) {
      return NextResponse.json(
        { error: "无法从文件中提取 HTML 内容" },
        { status: 400 }
      );
    }

    // Extract source URL from the HTML part headers
    const sourceUrl = htmlPart.contentLocation || undefined;

    // Extract Q&A pairs from HTML
    let extractionResult = extractQuestions(htmlPart.content);

    // If DOM extraction produced too few results, try AI fallback
    if (
      extractionResult.questions.length < 5 &&
      process.env.ANTHROPIC_API_KEY
    ) {
      try {
        extractionResult = await aiExtractQuestions(htmlPart.content);
      } catch {
        // Keep the DOM extraction results if AI fails
      }
    }

    if (extractionResult.questions.length === 0) {
      return NextResponse.json(
        { error: "未能从文件中提取到面试题目" },
        { status: 400 }
      );
    }

    // Store in database
    const db = getDb();

    // Create or update topic
    const slug = extractionResult.topicName
      .toLowerCase()
      .replace(/[^a-z0-9一-鿿]+/g, "-")
      .replace(/^-|-$/g, "")
      || `topic-${Date.now()}`;

    const topicColor = getTopicColor(extractionResult.topicName);

    const existingTopic = db
      .prepare("SELECT id FROM topics WHERE name = ?")
      .get(extractionResult.topicName) as { id: number } | undefined;

    let topicId: number;

    if (existingTopic) {
      topicId = existingTopic.id;
      // Update question count
      db.prepare("UPDATE topics SET question_count = ? WHERE id = ?").run(
        extractionResult.questions.length,
        topicId
      );
    } else {
      const result = db
        .prepare(
          `INSERT INTO topics (name, slug, description, icon, color, question_count)
         VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(
          extractionResult.topicName,
          slug,
          `${extractionResult.topicName} 面试题`,
          "📝",
          topicColor,
          extractionResult.questions.length
        );
      topicId = result.lastInsertRowid as number;
    }

    // Insert questions (skip duplicates)
    const insertQuestion = db.prepare(
      `INSERT OR IGNORE INTO questions (topic_id, question_number, question_text, standard_answer, source_url)
       VALUES (?, ?, ?, ?, ?)`
    );

    const insertTransaction = db.transaction(() => {
      for (const q of extractionResult.questions) {
        insertQuestion.run(
          topicId,
          q.questionNumber,
          q.questionText,
          q.answerHtml,
          sourceUrl || null
        );
      }
    });

    insertTransaction();

    // Record upload
    db.prepare(
      `INSERT INTO uploads (filename, topic_name, questions_imported, status)
       VALUES (?, ?, ?, 'done')`
    ).run(file.name, extractionResult.topicName, extractionResult.questions.length);

    return NextResponse.json({
      success: true,
      topicId,
      topicName: extractionResult.topicName,
      questionsImported: extractionResult.questions.length,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "上传处理失败" },
      { status: 500 }
    );
  }
}

function getTopicColor(topicName: string): string {
  const colorMap: Record<string, string> = {
    mysql: "#0EA5E9",
    java: "#F97316",
    spring: "#22C55E",
    jvm: "#EF4444",
    redis: "#EF4444",
    mq: "#14B8A6",
    kafka: "#14B8A6",
    rabbitmq: "#14B8A6",
    rocketmq: "#14B8A6",
    mybatis: "#EF4444",
    hibernate: "#8B5CF6",
    docker: "#0EA5E9",
    kubernetes: "#0EA5E9",
    linux: "#F97316",
    network: "#14B8A6",
    os: "#22C55E",
    "设计模式": "#EAB308",
    "微服务": "#06B6D4",
    "分布式": "#06B6D4",
  };

  const lower = topicName.toLowerCase();
  for (const [key, color] of Object.entries(colorMap)) {
    if (lower.includes(key)) return color;
  }

  return "#059669"; // default emerald
}
