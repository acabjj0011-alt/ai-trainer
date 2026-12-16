"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Play, Plus, Timer, TrendingUp } from "lucide-react";
import {
  CLIENT_PERSONAS,
  DIFFICULTY_LEVELS,
  SALES_FORMATS,
  SALES_FRAMEWORKS,
  SALES_INDUSTRIES,
} from "@/lib/ai/frameworks";

interface CustomScenarioItem {
  id: number;
  title: string;
  direction: string;
  industryOrDomain: string;
  frameworkOrFormat: string;
  clientPersona: string | null;
  difficulty: string;
}

export default function SalesTrainerPage() {
  const router = useRouter();
  const [framework, setFramework] = useState("PAS");
  const [industry, setIndustry] = useState<string>(SALES_INDUSTRIES[0]);
  const [customIndustry, setCustomIndustry] = useState("");
  const [format, setFormat] = useState<string>(SALES_FORMATS[0].id);
  const [persona, setPersona] = useState<string>(CLIENT_PERSONAS[0].id);
  const [difficulty, setDifficulty] = useState<string>("adaptive");
  const [isExamMode, setIsExamMode] = useState(false);
  const [examMinutes, setExamMinutes] = useState(10);
  const [scenarios, setScenarios] = useState<CustomScenarioItem[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState<number | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/scenarios")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.scenarios)) {
          setScenarios(
            data.scenarios.filter(
              (s: CustomScenarioItem) => s.direction === "sales"
            )
          );
        }
      })
      .catch(() => {});
  }, []);

  const activeFramework = SALES_FRAMEWORKS.find((f) => f.code === framework);

  const handleStart = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/trainings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          direction: "sales",
          topic: framework,
          subFormat: format,
          industryOrDomain: customIndustry.trim() || industry,
          clientPersona:
            format === "simulation" || format === "objections" ? persona : null,
          difficulty,
          isExamMode,
          timeLimitSeconds: isExamMode ? examMinutes * 60 : null,
          customScenarioId: selectedScenarioId,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Не удалось запустить тренировку.");
        return;
      }
      router.push(`/trainer/session/${data.session.id}`);
    } catch {
      setError("Сетевая ошибка при запуске тренировки.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-[var(--accent)]">
            <TrendingUp className="h-3.5 w-3.5" />
            Направление 01
          </span>
          <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
            Тренажёр продаж и маркетинга
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Выберите методику из 12 фреймворков, формат работы и характер
            клиента.
          </p>
        </div>
        <Link
          href="/scenarios"
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
        >
          <Plus className="h-4 w-4" />
          <span>Свои сценарии</span>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* 12 Frameworks */}
          <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              1. Методика продаж или копирайтинга (12)
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SALES_FRAMEWORKS.map((fw) => (
                <button
                  key={fw.code}
                  type="button"
                  onClick={() => setFramework(fw.code)}
                  className={`rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                    framework === fw.code
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-page)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <div className="font-mono text-sm font-semibold">
                    {fw.code}
                  </div>
                  <div className="truncate text-[11px] text-[var(--text-muted)]">
                    {fw.fullName}
                  </div>
                </button>
              ))}
            </div>

            {activeFramework ? (
              <div className="mt-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3.5 text-xs">
                <div className="font-semibold text-[var(--text-primary)]">
                  {activeFramework.fullName} — {activeFramework.bestFor}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {activeFramework.steps.map((s) => (
                    <span
                      key={s.key}
                      className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-[var(--text-secondary)]"
                    >
                      <strong>{s.key}</strong>: {s.title}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
          </section>

          {/* Format & Industry */}
          <section className="grid gap-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:grid-cols-2">
            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                2. Формат тренировки
              </h2>
              <div className="space-y-1.5">
                {SALES_FORMATS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFormat(f.id)}
                    className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                      format === f.id
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] font-medium text-[var(--accent)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-page)] text-[var(--text-primary)]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                3. Сфера бизнеса и сложность
              </h2>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 text-sm text-[var(--text-primary)]"
              >
                {SALES_INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={customIndustry}
                onChange={(e) => setCustomIndustry(e.target.value)}
                placeholder="Или введите свою нишу (опционально)"
                className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 text-sm text-[var(--text-primary)]"
              />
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
          </section>

          {/* Persona & Custom Scenario */}
          <section className="grid gap-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:grid-cols-2">
            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                4. Характер клиента
              </h2>
              <div className="space-y-1.5">
                {CLIENT_PERSONAS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPersona(p.id)}
                    className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                      persona === p.id
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] font-medium text-[var(--accent)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-page)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                5. Свой сценарий (опционально)
              </h2>
              <select
                value={selectedScenarioId ?? ""}
                onChange={(e) =>
                  setSelectedScenarioId(
                    e.target.value ? Number(e.target.value) : null
                  )
                }
                className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="">Без привязки (AI сгенерирует кейс)</option>
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
              <p className="text-xs text-[var(--text-muted)]">
                Можно создать сценарий со своим продуктом и ЦА на странице «Свои
                сценарии».
              </p>
            </div>
          </section>
        </div>

        {/* Summary & Start */}
        <aside className="h-fit space-y-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Параметры запуска
          </h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-[var(--text-muted)]">Методика</dt>
              <dd className="font-mono font-semibold">{framework}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-muted)]">Формат</dt>
              <dd className="text-right">
                {SALES_FORMATS.find((f) => f.id === format)?.label}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-muted)]">Сфера</dt>
              <dd className="text-right">{customIndustry.trim() || industry}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--text-muted)]">Сложность</dt>
              <dd>
                {DIFFICULTY_LEVELS.find((d) => d.id === difficulty)?.label}
              </dd>
            </div>
          </dl>

          <div className="border-t border-[var(--border-hairline)] pt-4">
            <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={isExamMode}
                onChange={(e) => setIsExamMode(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              <Timer className="h-4 w-4 text-[var(--warn)]" />
              <span>Режим экзамена (без подсказок)</span>
            </label>
            {isExamMode ? (
              <div className="mt-3 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <span>Таймер (мин):</span>
                <input
                  type="number"
                  min={3}
                  max={60}
                  value={examMinutes}
                  onChange={(e) => setExamMinutes(Number(e.target.value) || 10)}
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
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50 cursor-pointer"
          >
            <Play className="h-4 w-4" />
            <span>{loading ? "Генерация задания..." : "Начать тренировку"}</span>
          </button>
        </aside>
      </div>
    </div>
  );
}
