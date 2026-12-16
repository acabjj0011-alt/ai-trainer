import type {
  EvaluationPayload,
  LearningPlanPayload,
  QuestionPayload,
  SummaryPayload,
} from "@/db/schema";
import { SALES_FRAMEWORKS } from "./frameworks";

export interface SessionContext {
  direction: "sales" | "interview";
  topic: string;
  subFormat: string;
  industryOrDomain: string;
  clientPersona?: string | null;
  resolvedDifficulty: string;
  vacancyContext?: string | null;
  customScenario?: {
    title: string;
    productDescription: string;
    targetAudience: string;
  } | null;
}

export interface InitialTurnOutput {
  message: string;
  questionPayload: QuestionPayload;
}

export interface EvaluateAndNextOutput {
  evaluation: EvaluationPayload;
  nextMessage: string;
  nextQuestionPayload: QuestionPayload;
}

function getFrameworkDescription(code: string): string {
  const fw = SALES_FRAMEWORKS.find(
    (f) => f.code.toLowerCase() === code.toLowerCase()
  );
  if (!fw) return `Методика: ${code}`;
  const steps = fw.steps.map((s) => `${s.key} (${s.title}): ${s.description}`).join("; ");
  return `Методика ${fw.code} (${fw.fullName}). Этапы: ${steps}.`;
}

export function buildInitialTurnPrompts(ctx: SessionContext): {
  systemPrompt: string;
  userPrompt: string;
} {
  const isSales = ctx.direction === "sales";
  const frameworkInfo = isSales ? getFrameworkDescription(ctx.topic) : "";
  const customBlock = ctx.customScenario
    ? `\nПользовательский сценарий: "${ctx.customScenario.title}". Продукт/услуга: ${ctx.customScenario.productDescription}. Целевая аудитория: ${ctx.customScenario.targetAudience}.`
    : "";
  const vacancyBlock = ctx.vacancyContext
    ? `\nКонтекст вакансии / пробелов кандидата:\n${ctx.vacancyContext}`
    : "";

  const systemPrompt = [
    "Ты эксперт-тренер и строгий, но конструктивный оценщик в платформе SkillForge.",
    "Отвечай строго на русском языке (технические термины оставляй на английском, если так принято).",
    "Возвращай ТОЛЬКО валидный JSON без markdown-обёрток.",
    isSales
      ? `Направление: Продажи и маркетинг. ${frameworkInfo}`
      : `Направление: Подготовка к профессиональным собеседованиям. Специализация: ${ctx.topic}.`,
  ].join("\n");

  const payloadHint =
    ctx.subFormat === "quiz"
      ? `Сгенерируй первый тестовый вопрос формата quiz с 4 вариантами ответа (options: string[4]) и индексом правильного ответа (correctOptionIndex: 0..3).`
      : ctx.subFormat === "bugfix"
        ? `Сгенерируй практическую задачу формата bugfix: опиши задание в message и помести проблемный код/архитектуру/текст с 2-3 реальными ошибками в questionPayload.codeOrTextWithBugs.`
        : ctx.subFormat === "case"
          ? `Сгенерируй практический кейс формата case: опиши задачу в message и детали/метрики кейса в questionPayload.caseContext.`
          : `Сгенерируй вводную ситуацию и первый вопрос/реплику (type: "open"). Если это симуляция клиента, начни диалог от лица клиента с учётом его характера.`;

  const userPrompt = [
    `Параметры тренировки:`,
    `- Сфера / направление: ${ctx.industryOrDomain}`,
    `- Тема / методика: ${ctx.topic}`,
    `- Формат: ${ctx.subFormat}`,
    `- Сложность: ${ctx.resolvedDifficulty}`,
    ctx.clientPersona ? `- Характер клиента: ${ctx.clientPersona}` : "",
    customBlock,
    vacancyBlock,
    "",
    payloadHint,
    "",
    `Верни JSON строго по схеме:`,
    `{
  "message": "Текст задания или реплики для пользователя",
  "questionPayload": {
    "type": "open" | "quiz" | "case" | "bugfix",
    "options": ["..."],
    "correctOptionIndex": 0,
    "codeOrTextWithBugs": "...",
    "caseContext": "..."
  }
}`,
  ]
    .filter(Boolean)
    .join("\n");

  return { systemPrompt, userPrompt };
}

export function buildEvaluateAndNextPrompts(params: {
  ctx: SessionContext;
  history: Array<{ role: "assistant" | "user"; content: string }>;
  userAnswer: string;
}): { systemPrompt: string; userPrompt: string } {
  const { ctx, history, userAnswer } = params;
  const isSales = ctx.direction === "sales";
  const frameworkInfo = isSales ? getFrameworkDescription(ctx.topic) : "";

  const systemPrompt = [
    "Ты эксперт-тренер платформы SkillForge. Оцени последний ответ пользователя в контексте всей сессии, дай объективную оценку от 0 до 100 и сгенерируй следующий шаг тренировки.",
    "Отвечай строго на русском языке. Возвращай ТОЛЬКО валидный JSON.",
    isSales
      ? `Проверяй соблюдение этапов методики ${ctx.topic}. ${frameworkInfo}`
      : `Оценивай техническую/профессиональную точность, глубину, структуру ответа и соответствие уровню ${ctx.resolvedDifficulty}.`,
  ].join("\n");

  const historyText = history
    .map((h) => `${h.role === "assistant" ? "Тренер" : "Пользователь"}: ${h.content}`)
    .join("\n\n");

  const nextHint =
    ctx.subFormat === "quiz"
      ? `Сгенерируй следующий новый тестовый вопрос (type: "quiz", 4 варианта, correctOptionIndex).`
      : ctx.subFormat === "bugfix"
        ? `Сгенерируй следующую задачу на поиск и исправление ошибок (type: "bugfix", codeOrTextWithBugs).`
        : ctx.subFormat === "case"
          ? `Задай следующий уточняющий вопрос или усложнение по кейсу (type: "case").`
          : `Сформулируй следующий логичный уточняющий вопрос интервьюера или ответную реплику клиента с учётом его характера (${ctx.clientPersona || "нейтральный"}) и ответа пользователя.`;

  const userPrompt = [
    `Контекст: ${ctx.direction}, тема "${ctx.topic}", формат "${ctx.subFormat}", сфера "${ctx.industryOrDomain}", сложность "${ctx.resolvedDifficulty}".`,
    ctx.vacancyContext ? `Вакансия/пробелы:\n${ctx.vacancyContext}` : "",
    "",
    `История диалога:`,
    historyText,
    "",
    `Последний ответ пользователя:`,
    userAnswer,
    "",
    nextHint,
    "",
    `Верни JSON строго по схеме:`,
    `{
  "evaluation": {
    "score": 0..100,
    "criteria": [
      { "name": "Критерий 1", "score": 0..100, "comment": "Пояснение" },
      { "name": "Критерий 2", "score": 0..100, "comment": "Пояснение" },
      { "name": "Критерий 3", "score": 0..100, "comment": "Пояснение" }
    ],
    "feedback": "Разбор сильных сторон и ошибок в ответе (2-4 предложения)",
    "improvedAnswer": "Эталонный улучшенный вариант ответа в контексте текущей задачи"${
      isSales
        ? `,
    "frameworkCheck": [
      { "step": "Название этапа методики", "passed": true, "note": "Краткий комментарий" }
    ]`
        : ""
    }
  },
  "nextMessage": "Следующий вопрос или реплика клиента",
  "nextQuestionPayload": {
    "type": "open" | "quiz" | "case" | "bugfix",
    "options": ["..."],
    "correctOptionIndex": 0,
    "codeOrTextWithBugs": "...",
    "caseContext": "..."
  }
}`,
  ]
    .filter(Boolean)
    .join("\n");

  return { systemPrompt, userPrompt };
}

export function buildHintPrompts(params: {
  ctx: SessionContext;
  lastQuestion: string;
}): { systemPrompt: string; userPrompt: string } {
  return {
    systemPrompt:
      "Ты наставник в тренажёре SkillForge. Дай короткую, практичную подсказку (2–3 предложения) без раскрытия готового ответа. Верни JSON {\"hint\": \"...\"}.",
    userPrompt: `Направление: ${params.ctx.direction}, тема: ${params.ctx.topic}, формат: ${params.ctx.subFormat}. Текущее задание/вопрос: ${params.lastQuestion}`,
  };
}

export function buildFinishSummaryPrompts(params: {
  ctx: SessionContext;
  turns: Array<{
    role: string;
    content: string;
    evaluationJson?: EvaluationPayload | null;
  }>;
}): { systemPrompt: string; userPrompt: string } {
  const transcript = params.turns
    .map((t) => {
      const score =
        t.evaluationJson?.score !== undefined
          ? ` [Оценка: ${t.evaluationJson.score}/100]`
          : "";
      return `${t.role === "assistant" ? "Тренер" : "Пользователь"}${score}: ${t.content}`;
    })
    .join("\n\n");

  return {
    systemPrompt:
      "Ты аналитик обучения SkillForge. Подведи итог завершённой тренировки на русском языке. Верни ТОЛЬКО валидный JSON.",
    userPrompt: `Параметры: ${params.ctx.direction}, тема "${params.ctx.topic}", формат "${params.ctx.subFormat}", сложность "${params.ctx.resolvedDifficulty}".\n\nХод тренировки:\n${transcript}\n\nВерни JSON:\n{\n  "strengths": ["Сильная сторона 1", "..."],\n  "weaknesses": ["Зона роста 1", "..."],\n  "recommendations": ["Конкретная рекомендация 1", "..."]\n}`,
  };
}

export function buildLearningPlanPrompts(params: {
  goal: string;
  recentStats: Array<{
    direction: string;
    topic: string;
    finalScore: number | null;
    weaknesses: string[];
  }>;
}): { systemPrompt: string; userPrompt: string } {
  return {
    systemPrompt:
      "Ты персональный методист SkillForge. Составь реалистичный 7-дневный план развития профессиональных навыков на русском языке. Верни ТОЛЬКО валидный JSON.",
    userPrompt: `Цель пользователя: ${params.goal}\n\nНедавние результаты:\n${JSON.stringify(params.recentStats)}\n\nВерни JSON строго по схеме:\n{\n  "summary": "Общая стратегия на неделю",\n  "focusSkills": ["Навык 1", "Навык 2", "Навык 3"],\n  "days": [\n    {\n      "day": 1,\n      "title": "Заголовок дня",\n      "direction": "sales" | "interview",\n      "topic": "Методика или специализация",\n      "format": "Формат тренировки",\n      "taskDescription": "Что именно отработать и на что обратить внимание"\n    }\n  ]\n}`,
  };
}

export type { LearningPlanPayload, SummaryPayload };
