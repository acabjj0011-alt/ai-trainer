"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Flag,
  Lightbulb,
  Send,
  Timer,
  XCircle,
} from "lucide-react";
import { VoiceInputButton } from "@/components/VoiceInputButton";
import type {
  EvaluationPayload,
  QuestionPayload,
  SummaryPayload,
} from "@/db/schema";

interface SessionData {
  id: number;
  direction: "sales" | "interview";
  topic: string;
  subFormat: string;
  industryOrDomain: string;
  clientPersona: string | null;
  resolvedDifficulty: string;
  isExamMode: boolean;
  timeLimitSeconds: number | null;
  status: "active" | "completed";
  finalScore: number | null;
  summaryJson: SummaryPayload | null;
  startedAt: string;
}

interface TurnData {
  id: number;
  turnIndex: number;
  role: "assistant" | "user";
  content: string;
  inputMode: "text" | "voice" | "choice";
  questionPayload: QuestionPayload | null;
  evaluationJson: EvaluationPayload | null;
}

export default function TrainingSessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [session, setSession] = useState<SessionData | null>(null);
  const [turns, setTurns] = useState<TurnData[]>([]);
  const [answer, setAnswer] = useState("");
  const [inputMode, setInputMode] = useState<"text" | "voice">("text");
  const [hint, setHint] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/trainings/${id}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setError(data.error || "Не удалось загрузить сессию.");
          return;
        }
        setSession(data.session);
        setTurns(data.turns || []);
        if (
          data.session.isExamMode &&
          data.session.status === "active" &&
          data.session.timeLimitSeconds
        ) {
          const elapsed = Math.floor(
            (Date.now() - new Date(data.session.startedAt).getTime()) / 1000
          );
          setSecondsLeft(Math.max(0, data.session.timeLimitSeconds - elapsed));
        }
      })
      .catch(() => {
        if (active) setError("Ошибка загрузки сессии.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleFinish = useCallback(async () => {
    if (finishing) return;
    setFinishing(true);
    setError("");
    try {
      const res = await fetch(`/api/trainings/${id}/finish`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось завершить тренировку.");
        return;
      }
      setSession(data.session);
      setTurns(data.turns || []);
    } catch {
      setError("Ошибка при завершении тренировки.");
    } finally {
      setFinishing(false);
    }
  }, [finishing, id]);

  useEffect(() => {
    if (
      secondsLeft === null ||
      secondsLeft <= 0 ||
      session?.status !== "active"
    ) {
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(timer);
          handleFinish();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft, session?.status, handleFinish]);

  const sendAnswer = async (
    textToSend: string,
    mode: "text" | "voice" | "choice"
  ) => {
    if (!textToSend.trim() || submitting) return;
    setSubmitting(true);
    setError("");
    setHint("");
    try {
      const res = await fetch(`/api/trainings/${id}/turn`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer: textToSend.trim(), inputMode: mode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось отправить ответ.");
        return;
      }
      setTurns((prev) => [...prev, data.userTurn, data.assistantTurn]);
      setAnswer("");
      setInputMode("text");
    } catch {
      setError("Сетевая ошибка при отправке ответа.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleHint = async () => {
    setError("");
    try {
      const res = await fetch(`/api/trainings/${id}/hint`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Подсказка недоступна.");
        return;
      }
      setHint(data.hint);
    } catch {
      setError("Не удалось загрузить подсказку.");
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-[var(--text-muted)]">
        Загрузка тренировки...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
        <p className="text-sm text-[var(--danger)]">{error || "Сессия не найдена."}</p>
        <Link
          href="/"
          className="mt-4 inline-block text-sm text-[var(--accent)] hover:underline"
        >
          На главную
        </Link>
      </div>
    );
  }

  const lastTurn = turns[turns.length - 1];
  const activeQuizOptions =
    session.status === "active" &&
    lastTurn?.role === "assistant" &&
    lastTurn.questionPayload?.type === "quiz" &&
    Array.isArray(lastTurn.questionPayload.options)
      ? lastTurn.questionPayload.options
      : null;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[var(--text-muted)]">
            <span>
              {session.direction === "sales" ? "Продажи" : "Собеседование"}
            </span>
            <span>/</span>
            <span>{session.industryOrDomain}</span>
            <span>/</span>
            <span className="uppercase">{session.resolvedDifficulty}</span>
            {session.isExamMode ? (
              <span className="inline-flex items-center gap-1 rounded bg-[var(--warn)]/15 px-2 py-0.5 text-[var(--warn)]">
                <Timer className="h-3 w-3" />
                ЭКЗАМЕН
              </span>
            ) : null}
          </div>
          <h1 className="mt-1 text-xl font-bold text-[var(--text-primary)]">
            {session.topic} · {session.subFormat}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {secondsLeft !== null && session.status === "active" ? (
            <div className="rounded-lg border border-[var(--warn)]/40 bg-[var(--warn)]/10 px-3 py-1.5 font-mono text-sm font-semibold text-[var(--warn)]">
              {formatTimer(secondsLeft)}
            </div>
          ) : null}
          {session.status === "active" ? (
            <button
              type="button"
              onClick={handleFinish}
              disabled={finishing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-page)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer disabled:opacity-50"
            >
              <Flag className="h-4 w-4" />
              <span>{finishing ? "Подсчёт..." : "Завершить"}</span>
            </button>
          ) : (
            <div className="rounded-lg bg-[var(--teal-soft)] px-3.5 py-1.5 font-mono text-sm font-bold text-[var(--teal)]">
              Итог: {session.finalScore ?? 0}/100
            </div>
          )}
        </div>
      </div>

      {/* Turns */}
      <div className="space-y-4">
        {turns.map((turn) => (
          <div key={turn.id} className="space-y-2">
            <div
              className={`rounded-xl border p-5 ${
                turn.role === "assistant"
                  ? "border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                  : "border-[var(--accent)]/30 bg-[var(--accent-soft)]/50"
              }`}
            >
              <div className="mb-2 flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
                <span>
                  {turn.role === "assistant"
                    ? "AI-тренер"
                    : `Ваш ответ (${turn.inputMode})`}
                </span>
                {turn.evaluationJson ? (
                  <span className="font-mono font-semibold text-[var(--accent)]">
                    {turn.evaluationJson.score}/100
                  </span>
                ) : null}
              </div>

              <div className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-primary)]">
                {turn.content}
              </div>

              {turn.questionPayload?.caseContext ? (
                <div className="mt-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  <div className="mb-1 font-semibold text-[var(--text-primary)]">
                    Контекст кейса:
                  </div>
                  {turn.questionPayload.caseContext}
                </div>
              ) : null}

              {turn.questionPayload?.codeOrTextWithBugs ? (
                <pre className="mt-3 overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5 font-mono text-xs text-[var(--text-primary)]">
                  {turn.questionPayload.codeOrTextWithBugs}
                </pre>
              ) : null}
            </div>

            {turn.evaluationJson ? (
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">
                    Разбор ответа
                  </span>
                  <span className="font-mono text-xs font-semibold text-[var(--teal)]">
                    Оценка: {turn.evaluationJson.score} / 100
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {turn.evaluationJson.feedback}
                </p>

                {turn.evaluationJson.criteria?.length ? (
                  <div className="grid gap-2 sm:grid-cols-3">
                    {turn.evaluationJson.criteria.map((c, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-2.5 text-xs"
                      >
                        <div className="flex justify-between font-medium">
                          <span>{c.name}</span>
                          <span className="font-mono">{c.score}</span>
                        </div>
                        <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                          {c.comment}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : null}

                {turn.evaluationJson.frameworkCheck?.length ? (
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-[var(--text-primary)]">
                      Проверка методики:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {turn.evaluationJson.frameworkCheck.map((fc, i) => (
                        <span
                          key={i}
                          title={fc.note}
                          className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs ${
                            fc.passed
                              ? "bg-[var(--teal-soft)] text-[var(--teal)]"
                              : "bg-[var(--danger)]/10 text-[var(--danger)]"
                          }`}
                        >
                          {fc.passed ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <XCircle className="h-3 w-3" />
                          )}
                          {fc.step}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                {turn.evaluationJson.improvedAnswer ? (
                  <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3 text-xs">
                    <div className="font-semibold text-[var(--text-primary)]">
                      Эталонный вариант:
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-[var(--text-secondary)]">
                      {turn.evaluationJson.improvedAnswer}
                    </p>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        ))}
      </div>

      {/* Active controls */}
      {session.status === "active" ? (
        <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          {hint ? (
            <div className="flex items-start gap-2 rounded-lg border border-[var(--warn)]/30 bg-[var(--warn)]/10 p-3 text-xs text-[var(--text-primary)]">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warn)]" />
              <span>{hint}</span>
            </div>
          ) : null}

          {error ? (
            <div className="flex items-center gap-2 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 p-3 text-xs text-[var(--danger)]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {activeQuizOptions ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {activeQuizOptions.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={submitting}
                  onClick={() => sendAnswer(opt, "choice")}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3 text-left text-sm text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] cursor-pointer disabled:opacity-50"
                >
                  <span className="mr-2 font-mono text-xs text-[var(--text-muted)]">
                    {idx + 1}.
                  </span>
                  {opt}
                </button>
              ))}
            </div>
          ) : null}

          <textarea
            rows={4}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Напишите развёрнутый ответ или воспользуйтесь голосовым вводом..."
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <VoiceInputButton
                disabled={submitting}
                onTranscript={(chunk) => {
                  setInputMode("voice");
                  setAnswer((prev) => (prev ? `${prev} ${chunk}` : chunk));
                }}
              />
              {!session.isExamMode ? (
                <button
                  type="button"
                  onClick={handleHint}
                  disabled={submitting}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Lightbulb className="h-4 w-4 text-[var(--warn)]" />
                  <span>Подсказка</span>
                </button>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => sendAnswer(answer, inputMode)}
              disabled={submitting || !answer.trim()}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? "Оценка AI..." : "Отправить ответ"}</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* Completed summary */}
      {session.status === "completed" && session.summaryJson ? (
        <section className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Итоги тренировки
            </h2>
            <span className="font-mono text-lg font-bold text-[var(--teal)]">
              {session.finalScore ?? 0} / 100
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--teal)]">
                Сильные стороны
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs text-[var(--text-secondary)]">
                {session.summaryJson.strengths.map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--warn)]">
                Слабые стороны
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs text-[var(--text-secondary)]">
                {session.summaryJson.weaknesses.map((w, i) => (
                  <li key={i}>• {w}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                Рекомендации
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs text-[var(--text-secondary)]">
                {session.summaryJson.recommendations.map((r, i) => (
                  <li key={i}>• {r}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={
                session.direction === "sales"
                  ? "/trainer/sales"
                  : "/trainer/interview"
              }
              className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              Новая тренировка
            </Link>
            <Link
              href="/dashboard"
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Перейти в дашборд
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}
