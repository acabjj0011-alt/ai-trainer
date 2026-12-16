"use client";

import { useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechCtor = new () => SpeechRecognitionLike;

export function VoiceInputButton({
  onTranscript,
  disabled,
}: {
  onTranscript: (text: string) => void;
  disabled?: boolean;
}) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  const toggle = () => {
    setError("");
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechCtor;
      webkitSpeechRecognition?: SpeechCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setError("Распознавание речи не поддерживается в этом браузере.");
      return;
    }

    const recognition = new Ctor();
    recognition.lang = "ru-RU";
    recognition.interimResults = false;
    recognition.continuous = true;

    recognition.onresult = (event) => {
      let chunk = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) {
          chunk += event.results[i][0].transcript + " ";
        }
      }
      if (chunk.trim()) {
        onTranscript(chunk.trim());
      }
    };

    recognition.onerror = () => {
      setListening(false);
      setError("Ошибка микрофона или доступа к речи.");
    };

    recognition.onend = () => {
      setListening(false);
    };

    recRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={toggle}
        disabled={disabled}
        title={listening ? "Остановить запись" : "Ответить голосом"}
        className={`inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
          listening
            ? "border-[var(--danger)] bg-[var(--danger)]/10 text-[var(--danger)]"
            : "border-[var(--border-hairline)] bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        }`}
      >
        {listening ? (
          <>
            <MicOff className="h-4 w-4" />
            <span>Стоп</span>
          </>
        ) : (
          <>
            <Mic className="h-4 w-4" />
            <span>Голос</span>
          </>
        )}
      </button>
      {error ? (
        <span className="text-xs text-[var(--danger)]">{error}</span>
      ) : null}
    </div>
  );
}
