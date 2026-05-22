"use client";

import { useState, useRef, useCallback, useEffect } from "react";

interface UseVoiceRecognitionReturn {
  isListening: boolean;
  isSupported: boolean;
  isProcessing: boolean;
  transcript: string;
  interimTranscript: string;
  error: string;
  startListening: () => void;
  stopListening: () => void;
  resetTranscript: () => void;
}

export function useVoiceRecognition(): UseVoiceRecognitionReturn {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState("");
  const [isSupported, setIsSupported] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const speechRecognitionRef = useRef<any>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  // Detect support for both MediaRecorder and Web Speech API
  useEffect(() => {
    const hasMediaRecorder =
      typeof window !== "undefined" &&
      "MediaRecorder" in window &&
      "mediaDevices" in navigator;

    setIsSupported(hasMediaRecorder);
  }, []);

  const startListening = useCallback(async () => {
    setError("");
    setTranscript("");
    setInterimTranscript("");

    try {
      // 1. Start MediaRecorder for final accurate transcription
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "audio/mp4";

      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());

        if (chunksRef.current.length === 0) return;

        const audioBlob = new Blob(chunksRef.current, { type: mimeType });
        chunksRef.current = [];

        // Send to Whisper for accurate transcription
        setIsProcessing(true);
        try {
          const formData = new FormData();
          formData.append("audio", audioBlob, "recording.webm");

          const res = await fetch("/api/voice/transcribe", {
            method: "POST",
            body: formData,
          });

          const data = await res.json();
          if (res.ok && data.text) {
            // Replace with accurate Whisper result
            setTranscript(data.text);
            setInterimTranscript("");
          } else {
            setError(data.error || "转写失败");
          }
        } catch {
          setError("转写请求失败，请检查网络");
        }
        setIsProcessing(false);
      };

      recorder.onerror = () => {
        setError("录音设备出错");
        setIsListening(false);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);

      // 2. Start Web Speech API for real-time interim display
      const SpeechRecognitionAPI =
        window.SpeechRecognition || window.webkitSpeechRecognition;

      if (SpeechRecognitionAPI) {
        const speech = new SpeechRecognitionAPI();
        speech.continuous = true;
        speech.interimResults = true;
        speech.lang = "zh-CN";

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        speech.onresult = (event: any) => {
          let interim = "";
          let finalChunk = "";

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i];
            if (result.isFinal) {
              finalChunk += result[0].transcript;
            } else {
              interim += result[0].transcript;
            }
          }

          // Append final chunks, show interim
          if (finalChunk) {
            setTranscript((prev) => prev + finalChunk);
          }
          setInterimTranscript(interim);
        };

        speech.onerror = () => {
          // Silently ignore Web Speech API errors - Whisper is the authority
        };

        speech.onend = () => {
          // Auto-restart Web Speech API if still recording
          if (mediaRecorderRef.current?.state === "recording") {
            try {
              speech.start();
            } catch {
              // Can't restart, fine
            }
          }
        };

        speechRecognitionRef.current = speech;
        speech.start();
      }

      setIsListening(true);
    } catch {
      setError("无法访问麦克风，请检查浏览器权限");
      setIsListening(false);
    }
  }, []);

  const stopListening = useCallback(() => {
    // Stop MediaRecorder
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    // Stop Web Speech API
    if (speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
    }
    setIsListening(false);
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript("");
    setInterimTranscript("");
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current?.state !== "inactive") {
        mediaRecorderRef.current?.stop();
      }
      try {
        speechRecognitionRef.current?.stop();
      } catch {
        // ignore
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return {
    isListening,
    isSupported,
    isProcessing,
    transcript,
    interimTranscript,
    error,
    startListening,
    stopListening,
    resetTranscript,
  };
}
