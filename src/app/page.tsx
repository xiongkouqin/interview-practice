"use client";

import { useState, useEffect } from "react";
import { TopicCard } from "@/components/topics/TopicCard";
import { Button } from "@/components/ui/button";
import { Upload, Loader2 } from "lucide-react";
import Link from "next/link";
import type { TopicWithProgress } from "@/types";

export default function HomePage() {
  const [topics, setTopics] = useState<TopicWithProgress[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/topics")
      .then((res) => res.json())
      .then((data) => {
        setTopics(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">
            面试练习
          </h1>
          <p className="text-muted-foreground mt-2">
            Java 开发面试八股文练习平台 — 选择主题开始练习
          </p>
        </div>
        <Link href="/upload">
          <Button className="gap-2">
            <Upload className="w-4 h-4" />
            导入题库
          </Button>
        </Link>
      </div>

      {topics.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="text-6xl mb-4">📚</div>
          <h2 className="text-xl font-semibold mb-2">还没有题库</h2>
          <p className="text-muted-foreground mb-6 max-w-md">
            上传浏览器保存的 .mhtml 文件（例如 javabetter.cn 的面试题页面），
            系统将自动提取题目和标准答案
          </p>
          <Link href="/upload">
            <Button size="lg" className="gap-2">
              <Upload className="w-5 h-5" />
              导入第一份题库
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map((topic, i) => (
            <TopicCard key={topic.id} topic={topic} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
