"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, Search } from "lucide-react";
import { INTERVIEW_FORMATS, SALES_FRAMEWORKS } from "@/lib/ai/frameworks";

export default function KnowledgeBasePage() {
  const [query, setQuery] = useState("");

  const filtered = SALES_FRAMEWORKS.filter((fw) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      fw.code.toLowerCase().includes(q) ||
      fw.fullName.toLowerCase().includes(q) ||
      fw.bestFor.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            База знаний: 12 методик и форматы оценки
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Теория, структура каждого фреймворка и готовые практические примеры.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск методики (PAS, AIDA...)"
            className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      <section className="grid gap-4 md:grid-cols-2">
        {filtered.map((fw) => (
          <article
            key={fw.code}
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-base font-bold text-[var(--accent)]">
                {fw.code}
              </span>
              <span className="text-xs text-[var(--text-muted)]">
                {fw.fullName}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              <strong>Где применять:</strong> {fw.bestFor}
            </p>
            <div className="space-y-1.5">
              {fw.steps.map((s) => (
                <div
                  key={s.key}
                  className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5 text-xs"
                >
                  <span className="font-semibold text-[var(--text-primary)]">
                    {s.key} ({s.title}):
                  </span>{" "}
                  <span className="text-[var(--text-secondary)]">
                    {s.description}
                  </span>
                </div>
              ))}
            </div>
            <div className="rounded-md bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-primary)]">
              <strong>Пример:</strong> {fw.example}
            </div>
          </article>
        ))}
      </section>

      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[var(--teal)]" />
          <h2 className="text-base font-semibold">
            Форматы собеседований и 100-балльная шкала
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {INTERVIEW_FORMATS.map((f) => (
            <div
              key={f.id}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3 text-xs font-medium"
            >
              {f.label}
            </div>
          ))}
        </div>
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          Каждый ответ оценивается от 0 до 100 баллов по трём критериям:
          точность и глубина, структура изложения (соблюдение методики в
          продажах) и практическая применимость. В обычном режиме вы сразу
          получаете разбор и эталонный пример, в режиме экзамена — итоговый
          разбор после завершения таймера.
        </p>
        <Link
          href="/trainer/sales"
          className="inline-block text-xs font-medium text-[var(--accent)] hover:underline"
        >
          Перейти к практике →
        </Link>
      </section>
    </div>
  );
}
