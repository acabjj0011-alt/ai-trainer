import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Mic,
  Send,
  Timer,
  TrendingUp,
} from "lucide-react";

const SALES_METHODS = [
  "PAS",
  "AIDA",
  "BAB",
  "4P",
  "4U",
  "FAB",
  "ACCA",
  "PASTOR",
  "QUEST",
  "SLAP",
  "STAR",
  "HSO",
];

const INTERVIEW_FORMATS = [
  "Свободный ответ",
  "Тест с вариантами",
  "Симуляция собеседования",
  "Практический кейс",
  "Поиск и исправление ошибок",
];

export default function HomePage() {
  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-10">
        <div className="max-w-3xl space-y-4">
          <p className="font-mono text-xs uppercase tracking-wider text-[var(--teal)]">
            Платформа прикладной практики
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            AI-тренажёр продаж, маркетинга и подготовки к собеседованиям
          </h1>
          <p className="text-base leading-relaxed text-[var(--text-secondary)]">
            Отрабатывайте переговоры с разными типами клиентов, тестируйте
            продающие тексты по 12 методикам и проходите реалистичные
            собеседования по своей специальности или конкретной вакансии с
            объективной 100-балльной оценкой.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/trainer/sales"
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
            >
              <TrendingUp className="h-4 w-4" />
              <span>Тренажёр продаж</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/trainer/interview"
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-page)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
            >
              <Briefcase className="h-4 w-4" />
              <span>Подготовка к собеседованию</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Two Core Tracks */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent)]">
                <TrendingUp className="h-4 w-4" />
                Направление 01
              </span>
              <span className="font-mono text-xs text-[var(--text-muted)]">
                12 методик
              </span>
            </div>
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              Продажи и маркетинг
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Симуляция переговоров с клиентом, отработка возражений,
              презентация продуктов и написание продающих текстов. Настройка
              характера клиента: скептичный, агрессивный, сомневающийся или
              заинтересованный.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {SALES_METHODS.map((m) => (
                <span
                  key={m}
                  className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2 py-0.5 font-mono text-xs text-[var(--text-primary)]"
                >
                  {m}
                </span>
              ))}
            </div>
          </div>
          <div className="mt-6 border-t border-[var(--border-hairline)] pt-4">
            <Link
              href="/trainer/sales"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent)] hover:underline"
            >
              <span>Настроить тренировку продаж</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--teal)]">
                <Briefcase className="h-4 w-4" />
                Направление 02
              </span>
              <span className="font-mono text-xs text-[var(--text-muted)]">
                5 форматов
              </span>
            </div>
            <h2 className="text-xl font-semibold text-[var(--text-primary)]">
              Подготовка к собеседованиям
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Индивидуальные интервью по вашей специализации, грейду или
              вставленному описанию вакансии. AI задаёт уточняющие вопросы,
              разбирает ошибки и показывает эталонный ответ.
            </p>
            <ul className="space-y-1.5 pt-1">
              {INTERVIEW_FORMATS.map((fmt) => (
                <li
                  key={fmt}
                  className="flex items-center gap-2 text-sm text-[var(--text-primary)]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--teal)]" />
                  <span>{fmt}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6 border-t border-[var(--border-hairline)] pt-4">
            <Link
              href="/trainer/interview"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--teal)] hover:underline"
            >
              <span>Начать собеседование</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Platform capabilities */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <Mic className="h-5 w-5 text-[var(--accent)]" />
          <h3 className="mt-3 text-sm font-semibold">Текст и голос</h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            Отвечайте текстом или диктуйте ответ голосом с распознаванием речи.
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <Timer className="h-5 w-5 text-[var(--warn)]" />
          <h3 className="mt-3 text-sm font-semibold">Режим экзамена</h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            Таймер обратного отсчёта и отключение подсказок до завершения
            проверки.
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <BarChart3 className="h-5 w-5 text-[var(--teal)]" />
          <h3 className="mt-3 text-sm font-semibold">Адаптивный прогресс</h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            100-балльная шкала, графики динамики, работа над ошибками и
            AI-план.
          </p>
        </div>
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <Send className="h-5 w-5 text-[var(--accent)]" />
          <h3 className="mt-3 text-sm font-semibold">
            Telegram и конструктор резюме
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            Кнопочный Telegram-бот и персональные ссылки для тренировки
            пробелов из резюме.
          </p>
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-6 py-4">
        <div className="flex items-center gap-3">
          <BookOpen className="h-5 w-5 text-[var(--text-secondary)]" />
          <p className="text-sm text-[var(--text-primary)]">
            Изучите разбор всех 12 методик и критерии оценки в базе знаний перед
            стартом.
          </p>
        </div>
        <Link
          href="/knowledge"
          className="text-sm font-medium text-[var(--accent)] hover:underline"
        >
          Открыть базу знаний →
        </Link>
      </section>
    </div>
  );
}
