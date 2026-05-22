declare global {
  interface Window {
    SpeechRecognition?: {
      new (): {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        onresult: ((event: { resultIndex: number; results: { isFinal: boolean; [index: number]: { transcript: string } }[][] }) => void) | null;
        onerror: ((event: { error: string }) => void) | null;
        onend: (() => void) | null;
        start(): void;
        stop(): void;
        abort(): void;
      };
    };
    webkitSpeechRecognition?: Window["SpeechRecognition"];
  }
}

export {};
