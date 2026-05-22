import { NextRequest, NextResponse } from "next/server";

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

    // Read audio bytes from the uploaded file
    const audioBuffer = Buffer.from(await audioFile.arrayBuffer());

    // Build multipart/form-data body manually to avoid Node.js fetch issues
    const boundary = `----FormBoundary${Date.now()}`;
    const crlf = "\r\n";

    const header = [
      `--${boundary}`,
      `Content-Disposition: form-data; name="file"; filename="recording.webm"`,
      `Content-Type: ${audioFile.type || "audio/webm"}`,
      "",
      "",
    ].join(crlf);

    const footer = `${crlf}--${boundary}--${crlf}`;

    const modelPart = [
      `--${boundary}`,
      `Content-Disposition: form-data; name="model"`,
      "",
      "whisper-1",
    ].join(crlf);

    const languagePart = [
      `--${boundary}`,
      `Content-Disposition: form-data; name="language"`,
      "",
      "zh",
    ].join(crlf);

    const responseFormatPart = [
      `--${boundary}`,
      `Content-Disposition: form-data; name="response_format"`,
      "",
      "json",
    ].join(crlf);

    const bodyParts = [header, audioBuffer, modelPart, languagePart, responseFormatPart, footer];
    const bodyBuffer = Buffer.concat(
      bodyParts.map((p) =>
        typeof p === "string" ? Buffer.from(p, "utf-8") : p
      )
    );

    const response = await fetch(`${baseUrl}/audio/transcriptions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": `multipart/form-data; boundary=${boundary}`,
      },
      body: bodyBuffer,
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
