"use client";

import { Button } from "@/components/ui/button";
import { Volume2, Square } from "lucide-react";

interface VoicePlayerProps {
  isSpeaking: boolean;
  isSupported: boolean;
  text: string;
  onSpeak: (text: string) => void;
  onStop: () => void;
  label?: string;
}

export function VoicePlayer({
  isSpeaking,
  isSupported,
  text,
  onSpeak,
  onStop,
  label = "朗读",
}: VoicePlayerProps) {
  if (!isSupported || !text) {
    return null;
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => (isSpeaking ? onStop() : onSpeak(text))}
      className="gap-1"
    >
      {isSpeaking ? (
        <>
          <Square className="w-3 h-3" />
          停止
        </>
      ) : (
        <>
          <Volume2 className="w-3 h-3" />
          {label}
        </>
      )}
    </Button>
  );
}
