"use client";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Mic, MicOff, Square, Loader2 } from "lucide-react";

interface VoiceRecorderProps {
  isListening: boolean;
  isSupported: boolean;
  isProcessing?: boolean;
  error?: string;
  onStart: () => void;
  onStop: () => void;
  className?: string;
  variant?: "compact" | "full";
}

export function VoiceRecorder({
  isListening,
  isSupported,
  isProcessing = false,
  error,
  onStart,
  onStop,
  className,
  variant = "compact",
}: VoiceRecorderProps) {
  if (!isSupported) {
    return (
      <Button
        variant="outline"
        size="icon"
        disabled
        title="您的浏览器不支持录音功能，请使用 Chrome 或 Edge 浏览器"
        className={className}
      >
        <MicOff className="w-4 h-4" />
      </Button>
    );
  }

  if (isProcessing) {
    return (
      <Button
        variant="outline"
        size={variant === "full" ? "default" : "icon"}
        disabled
        className={cn("gap-2", className)}
      >
        <Loader2 className="w-4 h-4 animate-spin" />
        {variant === "full" && <span>转写中...</span>}
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        variant={isListening ? "accent" : "outline"}
        size={variant === "full" ? "default" : "icon"}
        onClick={isListening ? onStop : onStart}
        className={cn(
          "relative transition-all duration-200",
          isListening && "shadow-lg shadow-amber-500/25",
          className
        )}
        title={isListening ? "点击停止录音" : "点击开始语音输入"}
      >
        {isListening ? (
          <>
            <Square className="w-4 h-4" />
            {variant === "full" && <span>停止录音</span>}
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
            </span>
          </>
        ) : (
          <>
            <Mic className="w-4 h-4" />
            {variant === "full" && <span>开始语音输入</span>}
          </>
        )}
      </Button>
      {error && (
        <span className="text-xs text-destructive">{error}</span>
      )}
    </div>
  );
}
