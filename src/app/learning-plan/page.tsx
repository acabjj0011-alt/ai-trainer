"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Compass, Sparkles } from "lucide-react";
import type { LearningPlanPayload } from "@/db/schema";

interface StoredPlan {
  id: number;
  goal: string;
  planJson: LearningPlanPayload;
  createdAt: string;
}

export default function LearningPlanPage() {
  const [plan, setPlan] = useState<StoredPlan | null>(null);
  const [goal, setGoal] = useState(
    "Подготовиться к Middle/Senior позиции и уверенно отрабатывать возражения"
  );
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/learning-plan")
      .then((r) => r.json())
      .then((d) => setPlan(d?.plan || null))
      .finally(() => setLoading(false));
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setGenerating(true);
    try {
      const res = await fetch("/api/learning-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось создать план.");
        return;
      }
      setPlan(data.plan);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          Персональный AI-план обучения
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Недельный маршрут тренировок на основе вашей цели и результатов
          прошлых сессий.
        </p>
      </div>

      <form
        onSubmit={handleGenerate}
        className="flex flex-col gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center"
      >
        <input
          type="text"
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="Опишите вашу цель обучения"
          className="h-10 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 text-sm"
        />
        <button
          type="submit"
          disabled={generating}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-white hover:bg-[var(--accent-hover)] cursor-pointer disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          <span>{generating ? "Составление..." : "Сформировать план"}</span>
        </button>
      </form>

      {error ? (
        <div className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-4 py-3 text-sm text-[var(--danger)]">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="py-10 text-center text-sm text-[var(--text-muted)]">
          Загрузка плана...
        </div>
      ) : plan ? (
        <div className="space-y-6">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
            <div className="flex items-center gap-2 text-xs font-mono uppercase text-[var(--teal)]">
              <Compass className="h-4 w-4" />
              <span>Стратегия</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-primary)]">
              {plan.planJson.summary}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {plan.planJson.focusSkills.map((sk) => (
                <span
                  key={sk}
                  className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2.5 py-1 text-xs font-medium"
                >
                  {sk}
                </span>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {plan.planJson.days.map((d) => (
              <div
                key={d.day}
                className="flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)]">
                    <span>ДЕНЬ {d.day}</span>
                    <span>
                      {d.direction === "sales" ? "Продажи" : "Собеседование"}
                    </span>
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-[var(--text-primary)]">
                    {d.title}
                  </h3>
                  <div className="mt-1 text-xs font-medium text-[var(--accent)]">
                    {d.topic} · {d.format}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {d.taskDescription}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[var(--border-hairline)]">
                  <Link
                    href={
                      d.direction === "sales"
                        ? "/trainer/sales"
                        : "/trainer/interview"
                    }
                    className="text-xs font-medium text-[var(--accent)] hover:underline"
                  >
                    Перейти к тренировке →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-muted)]">
          Нажмите «Сформировать план», чтобы AI составил 7-дневный маршрут на
          основе ваших тренировок.
        </div>
      )}
    </div>
  );
}
