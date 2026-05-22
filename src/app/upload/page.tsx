"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UploadZone } from "@/components/upload/UploadZone";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import Link from "next/link";

type UploadStatus = "idle" | "uploading" | "success" | "error";

export default function UploadPage() {
  const router = useRouter();
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{
    topicName: string;
    questionsImported: number;
    topicId: number;
  } | null>(null);
  const [error, setError] = useState<string>("");

  const handleUpload = async (file: File) => {
    setStatus("uploading");
    setProgress(30);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      setProgress(60);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      setProgress(90);

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "上传失败");
      }

      setResult(data);
      setStatus("success");
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : "上传处理失败");
      setStatus("error");
      setProgress(0);
    }
  };

  const handleViewTopic = () => {
    if (result) {
      router.push(`/topics/${result.topicId}`);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          返回首页
        </Link>

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">导入面试题</CardTitle>
            <p className="text-sm text-muted-foreground">
              上传浏览器保存的 .mhtml 网页文件，自动提取面试题目和标准答案
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            {status === "success" && result && (
              <div className="flex flex-col items-center gap-4 py-8">
                <CheckCircle className="w-16 h-16 text-primary" />
                <div className="text-center">
                  <p className="text-lg font-semibold">导入成功!</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    主题: {result.topicName}，共导入 {result.questionsImported}{" "}
                    道题目
                  </p>
                </div>
                <div className="flex gap-3">
                  <Button onClick={handleViewTopic}>查看题目</Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setStatus("idle");
                      setResult(null);
                      setProgress(0);
                    }}
                  >
                    继续导入
                  </Button>
                </div>
              </div>
            )}
            {status === "error" && (
              <div className="flex flex-col items-center gap-4 py-8">
                <AlertCircle className="w-16 h-16 text-destructive" />
                <p className="text-lg font-semibold text-destructive">
                  导入失败
                </p>
                {error && (
                  <p className="text-sm text-muted-foreground">{error}</p>
                )}
                <Button
                  variant="outline"
                  onClick={() => {
                    setStatus("idle");
                    setError("");
                  }}
                >
                  重试
                </Button>
              </div>
            )}
            {status === "uploading" && (
              <div className="flex flex-col items-center gap-4 py-8">
                <Loader2 className="w-16 h-16 text-primary animate-spin" />
                <p className="text-lg font-medium">正在解析文件...</p>
                <Progress value={progress} className="w-64" />
              </div>
            )}
            {status === "idle" && (
              <UploadZone onUpload={handleUpload} disabled={false} />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
