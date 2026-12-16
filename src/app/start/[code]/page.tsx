"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Briefcase, Play } from "lucide-react";
import { INTERVIEW_FORMATS } from "@/lib/ai/frameworks";

interface HandoffData {
  shortCode: string;
  targetRole: string;
  matchScore: number;
  missingSkills: string[];
  vacancyText: string;
  candidateName: string | null;
}

export default function StartHandoffPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);
  const router = useRouter();
  const [handoff, setHandoff] = useState<HandoffData | null>(null);
  const [format, setFormat] = useState<string>("simulation");
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/external/resume-handoff?code=${encodeURIComponent(code)}`)
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok) {
          setError(d.error || "Персональная ссылка не найдена.");
          return;
        }
        setHandoff(d.handoff);
      })
      .catch(() => setError("Ошибка загрузки данных резюме."))
      .finally(() => setLoading(false));
  }, [code]);

  const handleStart = async () => {
    if (!handoff) return;
    setStarting(true);
    setError("");
    try {
      const res = await fetch("/api/trainings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          direction: "interview",
          topic: handoff.targetRole,
          subFormat: format,
          industryOrDomain: "Подготовка по резюме и вакансии",
          difficulty: "adaptive",
          handoffCode: handoff.shortCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось запустить тренировку.");
        return;
      }
      router.push(`/trainer/session/${data.session.id}`);
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-[var(--text-muted)]">
        Загрузка персонального профиля...
      </div>
    );
  }

  if (!handoff) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
        <AlertCircle className="mx-auto h-8 w-8 text-[var(--danger)]" />
        <p className="mt-3 text-sm text-[var(--danger)]">{error}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase text-[var(--teal)]">
            <Briefcase className="h-4 w-4" />
            Персональный старт из конструктора резюме
          </span>
          <span className="rounded-md bg-[var(--accent-soft)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--accent)]">
            Совпадение: {handoff.matchScore}%
          </span>
        </div>

        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          {handoff.targetRole}
        </h1>

        {handoff.candidateName ? (
          <p className="text-sm text-[var(--text-secondary)]">
            Кандидат: <strong>{handoff.candidateName}</strong>
          </p>
        ) : null}

        {handoff.missingSkills.length > 0 ? (
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[var(--text-primary)]">
              Навыки для приоритетной отработки:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {handoff.missingSkills.map((sk) => (
                <span
                  key={sk}
                  className="rounded border border-[var(--warn)]/40 bg-[var(--warn)]/10 px-2.5 py-0.5 text-xs font-medium text-[var(--warn)]"
                >
                  {sk}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        <div className="space-y-2 pt-2">
          <div className="text-xs font-semibold text-[var(--text-primary)]">
            Формат тренировки:
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {INTERVIEW_FORMATS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFormat(f.id)}
                className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                  format === f.id
                    ? "border-[var(--teal)] bg-[var(--teal-soft)] font-semibold text-[var(--teal)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-page)] text-[var(--text-primary)]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {error ? (
          <p className="text-xs text-[var(--danger)]">{error}</p>
        ) : null}

        <button
          type="button"
          onClick={handleStart}
          disabled={starting}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--teal)] text-sm font-medium text-white hover:opacity-90 cursor-pointer disabled:opacity-50"
        >
          <Play className="h-4 w-4" />
          <span>
            {starting
              ? "Формирование индивидуальных вопросов..."
              : "Начать тренировку по пробелам"}
          </span>
        </button>
      </div>
    </div>
  );
}
