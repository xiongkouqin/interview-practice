"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import type { TopicWithProgress } from "@/types";

const TOPIC_EMOJIS: Record<string, string> = {
  mysql: "🐬",
  java: "☕",
  spring: "🍃",
  jvm: "⚙️",
  redis: "🔴",
  kafka: "📨",
  rabbitmq: "🐰",
  rocketmq: "🚀",
  docker: "🐳",
  kubernetes: "☸️",
  linux: "🐧",
  mybatis: "🗄️",
  network: "🌐",
  mq: "📨",
  os: "💻",
};

function getEmoji(topicName: string): string {
  const lower = topicName.toLowerCase();
  for (const [key, emoji] of Object.entries(TOPIC_EMOJIS)) {
    if (lower.includes(key)) return emoji;
  }
  return "📝";
}

interface TopicCardProps {
  topic: TopicWithProgress;
  index: number;
}

export function TopicCard({ topic, index }: TopicCardProps) {
  const progress =
    topic.question_count > 0
      ? Math.round((topic.answered_count / topic.question_count) * 100)
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.3 }}
    >
      <Link href={`/topics/${topic.id}`}>
        <Card
          className="group relative overflow-hidden border-2 hover:shadow-lg transition-all duration-300 hover:-translate-y-1 cursor-pointer"
          style={{ borderColor: topic.color || "#059669" + "40" }}
        >
          <div
            className="absolute top-0 left-0 w-full h-1"
            style={{ backgroundColor: topic.color || "#059669" }}
          />
          <CardContent className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{getEmoji(topic.name)}</span>
                <div>
                  <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                    {topic.name}
                  </h3>
                  {topic.description && (
                    <p className="text-sm text-muted-foreground">
                      {topic.description}
                    </p>
                  )}
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {topic.question_count} 道题目
                </span>
                <span className="text-primary font-medium">
                  {topic.answered_count} 已答
                </span>
              </div>
              <Progress value={progress} />
            </div>
          </CardContent>
        </Card>
      </Link>
    </motion.div>
  );
}
