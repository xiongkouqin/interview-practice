import { NextRequest, NextResponse } from "next/server";
import FormData from "form-data";

export async function POST(request: NextRequest) {
  try {
    const reqFormData = await request.formData();
    const audioFile = reqFormData.get("audio") as File | null;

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

    // Read audio bytes from the uploaded file
    const audioBuffer = Buffer.from(await audioFile.arrayBuffer());

    // Use form-data package for reliable multipart encoding
    const form = new FormData();
    form.append("file", audioBuffer, {
      filename: "recording.webm",
      contentType: audioFile.type || "audio/webm",
    });
    form.append("model", "whisper-1");
    form.append("language", "zh");
    form.append("response_format", "json");

    const response = await fetch(`${baseUrl}/audio/transcriptions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        ...form.getHeaders(),
      },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      body: form.getBuffer() as any,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("STT API error:", response.status, errorText.slice(0, 300));
      return NextResponse.json(
        { error: `转写失败 (${response.status}): ${errorText.slice(0, 200)}` },
        { status: 502 }
      );
    }

    const data = await response.json();
    return NextResponse.json({ text: data.text || "" });
  } catch (error) {
    console.error("Transcription error:", error);
    const message = error instanceof Error ? error.message : "语音转写服务异常";
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
