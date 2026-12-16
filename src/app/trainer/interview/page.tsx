"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Briefcase, FileText, Play, Timer } from "lucide-react";
import {
  DIFFICULTY_LEVELS,
  INTERVIEW_DOMAINS,
  INTERVIEW_FORMATS,
} from "@/lib/ai/frameworks";

export default function InterviewTrainerPage() {
  const router = useRouter();
  const [domainId, setDomainId] = useState<string>(INTERVIEW_DOMAINS[0].id);
  const currentDomain =
    INTERVIEW_DOMAINS.find((d) => d.id === domainId) || INTERVIEW_DOMAINS[0];
  const [specialization, setSpecialization] = useState<string>(
    currentDomain.specializations[0]
  );
  const [format, setFormat] = useState<string>(INTERVIEW_FORMATS[0].id);
  const [difficulty, setDifficulty] = useState<string>("adaptive");
  const [vacancyText, setVacancyText] = useState("");
  const [isExamMode, setIsExamMode] = useState(false);
  const [examMinutes, setExamMinutes] = useState(15);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleDomainChange = (nextId: string) => {
    setDomainId(nextId);
    const found = INTERVIEW_DOMAINS.find((d) => d.id === nextId);
    if (found) setSpecialization(found.specializations[0]);
  };

  const handleStart = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/trainings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          direction: "interview",
          topic: specialization,
          subFormat: format,
          industryOrDomain: currentDomain.label,
          difficulty,
          vacancyContext: vacancyText.trim() || null,
          isExamMode,
          timeLimitSeconds: isExamMode ? examMinutes * 60 : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Не удалось запустить собеседование.");
        return;
      }
      router.push(`/trainer/session/${data.session.id}`);
    } catch {
      setError("Сетевая ошибка при запуске.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-[var(--teal)]">
          <Briefcase className="h-3.5 w-3.5" />
          Направление 02
        </span>
        <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
          Подготовка к собеседованиям
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          5 форматов практики — от тестовых вопросов и поиска ошибок до
          симуляции интервью под конкретную вакансию.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="grid gap-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:grid-cols-2">
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                1. Направление и специализация
              </h2>
              <select
                value={domainId}
                onChange={(e) => handleDomainChange(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 text-sm text-[var(--text-primary)]"
              >
                {INTERVIEW_DOMAINS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>

              <select
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 text-sm text-[var(--text-primary)]"
              >
                {currentDomain.specializations.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>

              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 text-sm text-[var(--text-primary)]"
              >
                {DIFFICULTY_LEVELS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                2. Формат тренировки (5)
              </h2>
              <div className="space-y-1.5">
                {INTERVIEW_FORMATS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFormat(f.id)}
                    className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                      format === f.id
                        ? "border-[var(--teal)] bg-[var(--teal-soft)] font-medium text-[var(--teal)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-page)] text-[var(--text-primary)]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[var(--teal)]" />
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                3. Подготовка по конкретной вакансии (опционально)
              </h2>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Вставьте текст вакансии — AI проанализирует требования, стек и
              сформирует индивидуальное собеседование.
            </p>
            <textarea
              rows={5}
              value={vacancyText}
              onChange={(e) => setVacancyText(e.target.value)}
              placeholder="Вставьте описание вакансии: обязанности, требования, стек технологий..."
              className="mt-3 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3 text-sm text-[var(--text-primary)] focus:border-[var(--teal)] focus:outline-none"
            />
          </section>
        </div>

        <aside className="h-fit space-y-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Параметры собеседования
          </h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--text-muted)]">Направление</dt>
              <dd className="text-right">{currentDomain.label}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--text-muted)]">Роль</dt>
              <dd className="text-right font-medium">{specialization}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--text-muted)]">Формат</dt>
              <dd className="text-right">
                {INTERVIEW_FORMATS.find((f) => f.id === format)?.label}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[var(--text-muted)]">Вакансия</dt>
              <dd>{vacancyText.trim() ? "Прикреплена" : "Общий профиль"}</dd>
            </div>
          </dl>

          <div className="border-t border-[var(--border-hairline)] pt-4">
            <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={isExamMode}
                onChange={(e) => setIsExamMode(e.target.checked)}
                className="h-4 w-4 accent-[var(--teal)]"
              />
              <Timer className="h-4 w-4 text-[var(--warn)]" />
              <span>Режим экзамена (таймер)</span>
            </label>
            {isExamMode ? (
              <div className="mt-3 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <span>Лимит (мин):</span>
                <input
                  type="number"
                  min={5}
                  max={90}
                  value={examMinutes}
                  onChange={(e) => setExamMinutes(Number(e.target.value) || 15)}
                  className="h-8 w-20 rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2 text-sm"
                />
              </div>
            ) : null}
          </div>

          {error ? (
            <div className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-3 py-2 text-xs text-[var(--danger)]">
              {error}
            </div>
          ) : null}

          <button
            type="button"
            onClick={handleStart}
            disabled={loading}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--teal)] text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Play className="h-4 w-4" />
            <span>{loading ? "Подготовка интервью..." : "Начать собеседование"}</span>
          </button>
        </aside>
      </div>
    </div>
  );
}
