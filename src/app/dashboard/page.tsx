"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Play,
  RotateCcw,
  Trophy,
} from "lucide-react";

interface DashboardStats {
  totalSessions: number;
  completedSessions: number;
  avgScore: number;
  bestScore: number;
  trend: Array<{ id: number; label: string; score: number; date: string }>;
  topicBreakdown: Array<{
    topic: string;
    direction: "sales" | "interview";
    subFormat: string;
    attempts: number;
    avgScore: number;
  }>;
  weakTopics: Array<{
    topic: string;
    direction: "sales" | "interview";
    subFormat: string;
    attempts: number;
    avgScore: number;
  }>;
  strengths: string[];
  weaknesses: string[];
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [retryingTopic, setRetryingTopic] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then((data) => {
        setAuthenticated(Boolean(data?.authenticated));
        setStats(data?.stats || null);
      })
      .finally(() => setLoading(false));
  }, []);

  const handlePracticeWeakTopic = async (topicItem: {
    topic: string;
    direction: "sales" | "interview";
    subFormat: string;
  }) => {
    setRetryingTopic(topicItem.topic);
    try {
      const res = await fetch("/api/trainings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          direction: topicItem.direction,
          topic: topicItem.topic,
          subFormat: topicItem.subFormat,
          industryOrDomain: "Работа над ошибками",
          difficulty: "adaptive",
        }),
      });
      const data = await res.json();
      if (res.ok && data?.session?.id) {
        router.push(`/trainer/session/${data.session.id}`);
      }
    } finally {
      setRetryingTopic(null);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-[var(--text-muted)]">
        Загрузка статистики...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
        <BarChart3 className="mx-auto h-8 w-8 text-[var(--accent)]" />
        <h1 className="mt-3 text-lg font-semibold">
          Войдите для просмотра дашборда
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Личная статистика, графики прогресса и работа над ошибками доступны
          авторизованным пользователям.
        </p>
        <Link
          href="/auth"
          className="mt-5 inline-flex rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
        >
          Войти или зарегистрироваться
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Дашборд прогресса
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Динамика баллов, сильные стороны и отработка слабых тем
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/trainer/sales"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
          >
            <Play className="h-4 w-4" />
            <span>Тренировка</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="text-xs text-[var(--text-muted)]">Всего сессий</div>
          <div className="mt-1 font-mono text-2xl font-bold">
            {stats?.totalSessions ?? 0}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="text-xs text-[var(--text-muted)]">Завершено</div>
          <div className="mt-1 font-mono text-2xl font-bold">
            {stats?.completedSessions ?? 0}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="text-xs text-[var(--text-muted)]">Средний балл</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--accent)]">
            {stats?.avgScore ?? 0}/100
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Лучший результат</span>
            <Trophy className="h-4 w-4 text-[var(--warn)]" />
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--teal)]">
            {stats?.bestScore ?? 0}/100
          </div>
        </div>
      </section>

      {/* Progress Chart */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          График динамики последних тренировок
        </h2>
        {stats?.trend && stats.trend.length > 0 ? (
          <div className="mt-4 flex h-44 items-end gap-2 border-b border-[var(--border-hairline)] pb-2">
            {stats.trend.map((pt) => (
              <Link
                key={pt.id}
                href={`/trainer/session/${pt.id}`}
                className="group flex flex-1 flex-col items-center gap-1.5"
                title={`${pt.label}: ${pt.score}/100`}
              >
                <span className="font-mono text-[11px] text-[var(--text-muted)] group-hover:text-[var(--text-primary)]">
                  {pt.score}
                </span>
                <div className="flex h-32 w-full items-end justify-center">
                  <div
                    style={{ height: `${Math.max(8, pt.score)}%` }}
                    className="w-full max-w-[36px] rounded-t-md bg-[var(--accent)]/85 transition-all group-hover:bg-[var(--accent)]"
                  />
                </div>
                <span className="w-full truncate text-center text-[10px] text-[var(--text-muted)]">
                  {pt.label}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-[var(--text-muted)]">
            Завершите хотя бы одну тренировку, чтобы увидеть график прогресса.
          </p>
        )}
      </section>

      {/* Weak topics (Mistake Review) + Strengths/Weaknesses */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <div className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4 text-[var(--warn)]" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Работа над ошибками (темы ниже 75 баллов)
            </h2>
          </div>
          {stats?.weakTopics && stats.weakTopics.length > 0 ? (
            <div className="mt-4 space-y-2.5">
              {stats.weakTopics.map((wt) => (
                <div
                  key={wt.topic}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3.5 py-2.5"
                >
                  <div>
                    <div className="text-sm font-medium text-[var(--text-primary)]">
                      {wt.topic}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      Средний балл: {wt.avgScore}/100 · Попыток: {wt.attempts}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={retryingTopic === wt.topic}
                    onClick={() => handlePracticeWeakTopic(wt)}
                    className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] cursor-pointer disabled:opacity-50"
                  >
                    {retryingTopic === wt.topic ? "Запуск..." : "Повторить"}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-sm text-[var(--text-muted)]">
              Пока нет слабых тем ниже 75 баллов.
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--teal)]">
              <CheckCircle2 className="h-4 w-4" />
              <span>Сильные стороны</span>
            </div>
            <ul className="mt-3 space-y-2 text-xs text-[var(--text-secondary)]">
              {stats?.strengths?.length ? (
                stats.strengths.map((s, i) => <li key={i}>• {s}</li>)
              ) : (
                <li className="text-[var(--text-muted)]">
                  Появятся после завершения тренировок.
                </li>
              )}
            </ul>
          </div>
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--warn)]">
              <AlertCircle className="h-4 w-4" />
              <span>Зоны роста</span>
            </div>
            <ul className="mt-3 space-y-2 text-xs text-[var(--text-secondary)]">
              {stats?.weaknesses?.length ? (
                stats.weaknesses.map((w, i) => <li key={i}>• {w}</li>)
              ) : (
                <li className="text-[var(--text-muted)]">
                  Появятся после завершения тренировок.
                </li>
              )}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
