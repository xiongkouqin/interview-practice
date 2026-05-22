"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Mic, MicOff } from "lucide-react";

interface VoiceRecorderProps {
  isListening: boolean;
  isSupported: boolean;
  onStart: () => void;
  onStop: () => void;
  className?: string;
}

export function VoiceRecorder({
  isListening,
  isSupported,
  onStart,
  onStop,
  className,
}: VoiceRecorderProps) {
  if (!isSupported) {
    return (
      <Button
        variant="outline"
        size="icon"
        disabled
        title="您的浏览器不支持语音识别，请使用 Chrome 浏览器"
        className={className}
      >
        <MicOff className="w-4 h-4" />
      </Button>
    );
  }

  return (
    <Button
      variant={isListening ? "accent" : "outline"}
      size="icon"
      onClick={isListening ? onStop : onStart}
      className={cn(
        "relative",
        isListening && "animate-pulse",
        className
      )}
      title={isListening ? "停止录音" : "开始语音输入"}
    >
      {isListening ? (
        <>
          <Mic className="w-4 h-4" />
          <span className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
          </span>
        </>
      ) : (
        <Mic className="w-4 h-4" />
      )}
    </Button>
  );
}
