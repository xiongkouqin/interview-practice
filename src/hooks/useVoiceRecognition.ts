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
  const [useServerMode, setUseServerMode] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  // Detect support
  useEffect(() => {
    const hasMediaRecorder =
      typeof window !== "undefined" &&
      "MediaRecorder" in window &&
      typeof navigator !== "undefined";

    setIsSupported(hasMediaRecorder);
  }, []);

  // Check server availability: try POST with empty body to check if endpoint responds
  useEffect(() => {
    fetch("/api/voice/transcribe", { method: "POST" })
      .then((res) => {
        // 400 = no file, 503 = no API key, both mean the endpoint is reachable
        setUseServerMode(res.status === 400 || res.status === 503);
      })
      .catch(() => setUseServerMode(false));
  }, []);

  const startListening = useCallback(async () => {
    setError("");
    setTranscript("");
    setInterimTranscript("");

    try {
      // Use MediaRecorder API for reliable audio capture
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });

      streamRef.current = stream;

      // Determine supported MIME type
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "audio/mp4";

      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        // Clean up stream
        stream.getTracks().forEach((t) => t.stop());

        if (chunksRef.current.length === 0) {
          setError("没有录制到音频，请重试");
          return;
        }

        const audioBlob = new Blob(chunksRef.current, { type: mimeType });
        chunksRef.current = [];

        // Attempt server transcription
        if (useServerMode) {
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
              setTranscript(data.text);
            } else {
              setError(data.error || "转写失败，请重试");
            }
          } catch {
            setError("转写请求失败，请检查网络");
          }
          setIsProcessing(false);
        } else {
          setError("语音转写服务不可用");
        }
      };

      recorder.onerror = () => {
        setError("录音设备出错，请重试");
        setIsListening(false);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250); // Collect data every 250ms for smooth processing
      setIsListening(true);
    } catch {
      setError("无法访问麦克风，请检查浏览器权限");
      setIsListening(false);
    }
  }, [useServerMode]);

  const stopListening = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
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
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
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
