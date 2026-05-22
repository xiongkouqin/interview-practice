import { NextRequest, NextResponse } from "next/server";

/**
 * Transcribe audio using a configurable STT API.
 * Supports OpenAI Whisper API format by default.
 *
 * Configure via .env.local:
 *   STT_API_KEY=sk-xxx (defaults to ANTHROPIC_API_KEY if unset)
 *   STT_BASE_URL=https://api.openai.com/v1 (OpenAI Whisper endpoint)
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const audioFile = formData.get("audio") as File | null;

    if (!audioFile) {
      return NextResponse.json({ error: "缺少音频文件" }, { status: 400 });
    }

    const apiKey =
      process.env.STT_API_KEY ||
      process.env.ANTHROPIC_API_KEY;

    if (!apiKey || apiKey === "your_api_key_here") {
      return NextResponse.json(
        { error: "STT 服务未配置，请在 .env.local 中设置 STT_API_KEY" },
        { status: 503 }
      );
    }

    const baseUrl =
      process.env.STT_BASE_URL || "https://api.openai.com/v1";

    // Send to STT API (OpenAI Whisper format)
    const sttFormData = new FormData();
    sttFormData.append("file", audioFile, "audio.webm");
    sttFormData.append("model", "whisper-1");
    sttFormData.append("language", "zh");
    sttFormData.append("response_format", "json");

    const response = await fetch(`${baseUrl}/audio/transcriptions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: sttFormData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("STT API error:", response.status, errorText);
      return NextResponse.json(
        { error: `语音转写失败 (${response.status})` },
        { status: 502 }
      );
    }

    const data = await response.json();
    return NextResponse.json({ text: data.text || "" });
  } catch (error) {
    console.error("Transcription error:", error);
    return NextResponse.json(
      { error: "语音转写服务异常" },
      { status: 500 }
    );
  }
}
