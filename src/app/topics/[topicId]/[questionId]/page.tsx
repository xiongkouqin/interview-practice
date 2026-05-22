"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  Sparkles,
  Eye,
  EyeOff,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import { MarkdownContent } from "@/components/questions/MarkdownContent";
import { toast } from "sonner";
import { VoiceRecorder } from "@/components/voice/VoiceRecorder";
import { VoicePlayer } from "@/components/voice/VoicePlayer";
import { useVoiceRecognition } from "@/hooks/useVoiceRecognition";
import { useSpeechSynthesis } from "@/hooks/useSpeechSynthesis";
import type { QuestionWithState, QuestionState } from "@/types";

export default function QuestionPracticePage({
  params,
}: {
  params: { topicId: string; questionId: string };
}) {
  const router = useRouter();
  const [question, setQuestion] = useState<QuestionWithState | null>(null);
  const [state, setState] = useState<QuestionState | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [allQuestions, setAllQuestions] = useState<{ id: number }[]>([]);

  const questionId = parseInt(params.questionId);
  const topicId = parseInt(params.topicId);

  // Voice hooks
  const voice = useVoiceRecognition();
  const tts = useSpeechSynthesis();

  // Sync voice transcript to answer text
  // During recording: show Web Speech API results in real-time
  // After recording: Whisper result replaces everything
  const prevProcessingRef = useRef(false);

  useEffect(() => {
    // When processing just completed (Whisper result arrived), replace answer
    if (prevProcessingRef.current && !voice.isProcessing && voice.transcript) {
      setAnswerText(voice.transcript);
    }
    prevProcessingRef.current = voice.isProcessing;
  }, [voice.isProcessing, voice.transcript]);

  // During recording, keep answerText in sync with accumulated transcript
  useEffect(() => {
    if (voice.isListening && (voice.transcript || voice.interimTranscript)) {
      setAnswerText(voice.transcript + voice.interimTranscript);
    }
  }, [voice.isListening, voice.transcript, voice.interimTranscript]);

  // Fetch question data
  useEffect(() => {
    setLoading(true);
    fetch(`/api/questions/${params.questionId}`)
      .then((res) => res.json())
      .then((data) => {
        setQuestion(data.question);
        setState(data.state);
        if (data.state?.last_answer_text) {
          setAnswerText(data.state.last_answer_text);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [params.questionId]);

  // Fetch all questions for navigation
  useEffect(() => {
    fetch(`/api/topics/${params.topicId}`)
      .then((res) => res.json())
      .then((data) => {
        setAllQuestions(
          data.questions.map((q: { id: number }) => ({ id: q.id }))
        );
      })
      .catch(() => {});
  }, [params.topicId]);

  const currentIndex = allQuestions.findIndex((q) => q.id === questionId);
  const prevId = currentIndex > 0 ? allQuestions[currentIndex - 1]?.id : null;
  const nextId =
    currentIndex < allQuestions.length - 1
      ? allQuestions[currentIndex + 1]?.id
      : null;

  const navigateTo = useCallback(
    (id: number) => {
      router.push(`/topics/${topicId}/${id}`);
    },
    [router, topicId]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        doEvaluate();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "ArrowRight" && nextId) {
        e.preventDefault();
        navigateTo(nextId);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "ArrowLeft" && prevId) {
        e.preventDefault();
        navigateTo(prevId);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextId, prevId, navigateTo, answerText]);

  const handleSave = async () => {
    try {
      const res = await fetch(`/api/questions/${params.questionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answerText }),
      });
      if (res.ok) {
        const data = await res.json();
        setState(data.state);
        toast.success("已保存");
      }
    } catch {
      toast.error("保存失败");
    }
  };

  const doEvaluate = async () => {
    if (!answerText.trim()) {
      toast.error("请先输入你的回答");
      return;
    }

    setEvaluating(true);
    try {
      const res = await fetch(
        `/api/questions/${params.questionId}/evaluate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answerText }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "评估失败");
        return;
      }

      // Update local state with the evaluation result
      setState((prev) => ({
        ...prev!,
        score: data.score,
        reason_not_full: data.reasonNotFull,
        last_answer_text: answerText,
        is_answered: 1,
        attempts: (prev?.attempts || 0) + 1,
      }));

      toast.success(`评分: ${data.score}/10`);
    } catch {
      toast.error("评估请求失败");
    }
    setEvaluating(false);
  };

  const getScoreColor = (score: number) => {
    if (score >= 8) return "text-emerald-500";
    if (score >= 5) return "text-amber-500";
    return "text-red-500";
  };

  const getScoreRing = (score: number) => {
    if (score >= 8) return "ring-emerald-500";
    if (score >= 5) return "ring-amber-500";
    return "ring-red-500";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (!question) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center">
        <p>题目未找到</p>
        <Link href="/" className="text-primary hover:underline mt-4 inline-block">
          返回首页
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Navigation bar */}
      <div className="flex items-center justify-between mb-6">
        <Link
          href={`/topics/${topicId}`}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          返回题目列表
        </Link>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => prevId && navigateTo(prevId)}
            disabled={!prevId}
          >
            <ArrowLeft className="w-3 h-3" />
            上一题
          </Button>
          <span className="text-sm text-muted-foreground">
            {currentIndex + 1} / {allQuestions.length}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => nextId && navigateTo(nextId)}
            disabled={!nextId}
          >
            下一题
            <ArrowRight className="w-3 h-3" />
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left: Question + Answer Input */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">
                  #{question.question_number} {question.question_text}
                </CardTitle>
                {state?.score != null && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className={`flex items-center justify-center w-12 h-12 rounded-full border-4 ${getScoreRing(state.score)}`}
                  >
                    <span
                      className={`text-lg font-bold ${getScoreColor(state.score)}`}
                    >
                      {state.score}
                    </span>
                  </motion.div>
                )}
              </div>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  你的回答
                </CardTitle>
                <VoiceRecorder
                  isListening={voice.isListening}
                  isSupported={voice.isSupported}
                  isProcessing={voice.isProcessing}
                  error={voice.error}
                  onStart={voice.startListening}
                  onStop={voice.stopListening}
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder={
                  voice.isListening
                    ? "正在收听... 请说话..."
                    : "在这里输入你的回答，或点击麦克风按钮使用语音输入"
                }
                value={
                  voice.isListening
                    ? answerText + (voice.interimTranscript ? "\n" + voice.interimTranscript : "")
                    : answerText
                }
                onChange={(e) => setAnswerText(e.target.value)}
                className="min-h-[200px]"
                disabled={voice.isListening}
              />
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  Ctrl+Enter 提交评估
                </span>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={handleSave}>
                    保存草稿
                  </Button>
                  <Button
                    onClick={doEvaluate}
                    disabled={evaluating || !answerText.trim()}
                    className="gap-2"
                  >
                    {evaluating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    AI 评估
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Evaluation + Standard Answer */}
        <div className="space-y-4">
          {/* Evaluation Result */}
          <AnimatePresence>
            {state?.reason_not_full && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Card className="border-amber-200 dark:border-amber-800">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-500" />
                        AI 评估反馈
                      </CardTitle>
                      <VoicePlayer
                        isSpeaking={tts.isSpeaking}
                        isSupported={tts.isSupported}
                        text={state.reason_not_full}
                        onSpeak={tts.speak}
                        onStop={tts.stop}
                        label="朗读反馈"
                      />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-sm dark:prose-invert max-w-none">
                      <MarkdownContent content={state.reason_not_full} />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Standard Answer */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Eye className="w-4 h-4" />
                  标准答案
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAnswer(!showAnswer)}
                >
                  {showAnswer ? (
                    <>
                      <EyeOff className="w-3 h-3 mr-1" />
                      隐藏
                    </>
                  ) : (
                    <>
                      <Eye className="w-3 h-3 mr-1" />
                      查看
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>
            {showAnswer && (
              <CardContent>
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  <MarkdownContent content={question.standard_answer || "暂无标准答案"} />
                </div>
              </CardContent>
            )}
          </Card>

          <div className="text-center text-xs text-muted-foreground">
            提示: Ctrl+{">"} 下一题, Ctrl+{"<"} 上一题
          </div>
        </div>
      </div>
    </div>
  );
}
