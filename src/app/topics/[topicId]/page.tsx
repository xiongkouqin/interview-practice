"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { motion } from "framer-motion";
import type { QuestionWithState, Topic } from "@/types";

export default function TopicDetailPage({
  params,
}: {
  params: { topicId: string };
}) {
  const router = useRouter();
  const [topic, setTopic] = useState<Topic | null>(null);
  const [questions, setQuestions] = useState<QuestionWithState[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/topics/${params.topicId}`)
      .then((res) => res.json())
      .then((data) => {
        setTopic(data.topic);
        setQuestions(data.questions);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [params.topicId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (!topic) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <p>主题未找到</p>
        <Link href="/" className="text-primary hover:underline mt-4 inline-block">
          返回首页
        </Link>
      </div>
    );
  }

  const answeredCount = questions.filter(
    (q) => q.state?.is_answered
  ).length;
  const totalCount = questions.length;
  const progress =
    totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;

  const getScoreBadge = (score: number | null | undefined) => {
    if (score == null) return null;
    let variant: "success" | "warning" | "destructive" | "outline" = "outline";
    if (score >= 8) variant = "success";
    else if (score >= 5) variant = "warning";
    else variant = "destructive";
    return (
      <Badge variant={variant}>{score} 分</Badge>
    );
  };

  const getStatusBadge = (q: QuestionWithState) => {
    if (!q.state?.is_answered) {
      return <Badge variant="outline">未练习</Badge>;
    }
    if (q.state.score != null && q.state.score < 8) {
      return <Badge variant="warning">需复习</Badge>;
    }
    return <Badge variant="success">已掌握</Badge>;
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        返回首页
      </Link>

      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2">{topic.name}</h1>
        {topic.description && (
          <p className="text-muted-foreground">{topic.description}</p>
        )}
        <div className="flex items-center gap-4 mt-4">
          <Progress value={progress} className="flex-1" />
          <span className="text-sm text-muted-foreground whitespace-nowrap">
            {answeredCount} / {totalCount} 已答
          </span>
        </div>
      </div>

      <div className="space-y-2">
        {questions.map((q, i) => (
          <motion.div
            key={q.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.02, duration: 0.2 }}
          >
            <Card
              className="cursor-pointer hover:shadow-md hover:border-primary/30 transition-all"
              onClick={() =>
                router.push(`/topics/${topic.id}/${q.id}`)
              }
            >
              <CardContent className="p-4 flex items-center gap-4">
                <span className="text-sm font-mono text-muted-foreground min-w-[2rem]">
                  #{q.question_number}
                </span>
                <span className="flex-1 text-sm line-clamp-2">
                  {q.question_text}
                </span>
                <div className="flex items-center gap-2">
                  {getScoreBadge(q.state?.score)}
                  {getStatusBadge(q)}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
