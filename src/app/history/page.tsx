"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, History } from "lucide-react";

interface SessionItem {
  id: number;
  direction: "sales" | "interview";
  topic: string;
  subFormat: string;
  industryOrDomain: string;
  resolvedDifficulty: string;
  isExamMode: boolean;
  status: "active" | "completed";
  finalScore: number | null;
  startedAt: string;
}

export default function HistoryPage() {
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [filter, setFilter] = useState<"all" | "sales" | "interview">("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/trainings")
      .then((r) => r.json())
      .then((data) => {
        setSessions(Array.isArray(data?.sessions) ? data.sessions : []);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = sessions.filter((s) =>
    filter === "all" ? true : s.direction === filter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            История тренировок
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Полный журнал сессий с переходом к диалогу, оценкам и разбору
          </p>
        </div>

        <div className="flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 text-xs font-medium">
          {(
            [
              { id: "all", label: "Все" },
              { id: "sales", label: "Продажи" },
              { id: "interview", label: "Собеседования" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 transition-colors cursor-pointer ${
                filter === tab.id
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[var(--text-muted)]">
          Загрузка истории...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center">
          <History className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            Тренировок пока нет. Запустите первую сессию в одном из тренажёров.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => (
            <Link
              key={s.id}
              href={`/trainer/session/${s.id}`}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--border-strong)]"
            >
              <div>
                <div className="flex items-center gap-2 font-mono text-xs text-[var(--text-muted)]">
                  <span>
                    {s.direction === "sales" ? "ПРОДАЖИ" : "СОБЕСЕДОВАНИЕ"}
                  </span>
                  <span>·</span>
                  <span>{s.industryOrDomain}</span>
                  <span>·</span>
                  <span>{s.resolvedDifficulty}</span>
                  {s.isExamMode ? <span>· ЭКЗАМЕН</span> : null}
                </div>
                <div className="mt-1 text-base font-semibold text-[var(--text-primary)]">
                  {s.topic} ({s.subFormat})
                </div>
              </div>

              <div className="flex items-center gap-4">
                {s.status === "completed" ? (
                  <span className="rounded-md bg-[var(--teal-soft)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--teal)]">
                    {s.finalScore ?? 0}/100
                  </span>
                ) : (
                  <span className="rounded-md bg-[var(--accent-soft)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--accent)]">
                    Активна
                  </span>
                )}
                <ArrowRight className="h-4 w-4 text-[var(--text-muted)]" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
