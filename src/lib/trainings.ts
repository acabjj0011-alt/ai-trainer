import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  customScenarios,
  resumeHandoffs,
  trainingSessions,
  trainingTurns,
  type SummaryPayload,
} from "@/db/schema";
import { resolveAdaptiveDifficulty } from "./adaptive";
import { generateAiJson } from "./ai/client";
import {
  buildEvaluateAndNextPrompts,
  buildFinishSummaryPrompts,
  buildHintPrompts,
  buildInitialTurnPrompts,
  type EvaluateAndNextOutput,
  type InitialTurnOutput,
  type SessionContext,
} from "./ai/prompts";

export interface CreateSessionInput {
  userId: number | null;
  telegramChatId?: string | null;
  direction: "sales" | "interview";
  topic: string;
  subFormat: string;
  industryOrDomain: string;
  clientPersona?: string | null;
  difficulty: string;
  isExamMode?: boolean;
  timeLimitSeconds?: number | null;
  vacancyContext?: string | null;
  customScenarioId?: number | null;
  handoffCode?: string | null;
}

export async function createTrainingSession(input: CreateSessionInput) {
  const db = getDb();

  let customScenarioData: SessionContext["customScenario"] = null;
  if (input.customScenarioId) {
    const [sc] = await db
      .select()
      .from(customScenarios)
      .where(eq(customScenarios.id, input.customScenarioId))
      .limit(1);
    if (sc) {
      customScenarioData = {
        title: sc.title,
        productDescription: sc.productDescription,
        targetAudience: sc.targetAudience,
      };
    }
  }

  let handoffId: number | null = null;
  let mergedVacancyContext = input.vacancyContext?.trim() || null;

  if (input.handoffCode) {
    const [handoff] = await db
      .select()
      .from(resumeHandoffs)
      .where(eq(resumeHandoffs.shortCode, input.handoffCode))
      .limit(1);
    if (handoff) {
      handoffId = handoff.id;
      const skills = handoff.missingSkills.join(", ");
      mergedVacancyContext = [
        `Целевая должность: ${handoff.targetRole} (совпадение резюме: ${handoff.matchScore}%).`,
        skills ? `Недостающие навыки для отработки: ${skills}.` : "",
        `Описание вакансии:\n${handoff.vacancyText}`,
      ]
        .filter(Boolean)
        .join("\n");

      await db
        .update(resumeHandoffs)
        .set({ usedCount: handoff.usedCount + 1 })
        .where(eq(resumeHandoffs.id, handoff.id));
    }
  }

  const resolvedDifficulty = await resolveAdaptiveDifficulty({
    userId: input.userId,
    direction: input.direction,
    topic: input.topic,
    requestedDifficulty: input.difficulty,
  });

  const ctx: SessionContext = {
    direction: input.direction,
    topic: input.topic,
    subFormat: input.subFormat,
    industryOrDomain: input.industryOrDomain,
    clientPersona: input.clientPersona || null,
    resolvedDifficulty,
    vacancyContext: mergedVacancyContext,
    customScenario: customScenarioData,
  };

  const prompts = buildInitialTurnPrompts(ctx);
  const initial = await generateAiJson<InitialTurnOutput>(prompts);

  const [session] = await db
    .insert(trainingSessions)
    .values({
      userId: input.userId,
      telegramChatId: input.telegramChatId || null,
      handoffId,
      customScenarioId: input.customScenarioId || null,
      direction: input.direction,
      topic: input.topic,
      subFormat: input.subFormat,
      industryOrDomain: input.industryOrDomain,
      clientPersona: input.clientPersona || null,
      difficulty: input.difficulty,
      resolvedDifficulty,
      isExamMode: Boolean(input.isExamMode),
      timeLimitSeconds: input.isExamMode
        ? input.timeLimitSeconds || 600
        : null,
      vacancyContext: mergedVacancyContext,
      status: "active",
    })
    .returning();

  const [firstTurn] = await db
    .insert(trainingTurns)
    .values({
      sessionId: session.id,
      turnIndex: 1,
      role: "assistant",
      content: initial.message,
      inputMode: "text",
      questionPayload: initial.questionPayload || { type: "open" },
    })
    .returning();

  return { session, firstTurn };
}

export async function submitTrainingTurn(params: {
  sessionId: number;
  answer: string;
  inputMode?: "text" | "voice" | "choice";
}) {
  const db = getDb();
  const [session] = await db
    .select()
    .from(trainingSessions)
    .where(eq(trainingSessions.id, params.sessionId))
    .limit(1);

  if (!session) {
    throw new Error("Сессия тренировки не найдена.");
  }
  if (session.status !== "active") {
    throw new Error("Эта тренировка уже завершена.");
  }

  const turns = await db
    .select()
    .from(trainingTurns)
    .where(eq(trainingTurns.sessionId, session.id))
    .orderBy(asc(trainingTurns.turnIndex));

  const history = turns.map((t) => ({
    role: t.role as "assistant" | "user",
    content: t.content,
  }));

  const ctx: SessionContext = {
    direction: session.direction as "sales" | "interview",
    topic: session.topic,
    subFormat: session.subFormat,
    industryOrDomain: session.industryOrDomain,
    clientPersona: session.clientPersona,
    resolvedDifficulty: session.resolvedDifficulty,
    vacancyContext: session.vacancyContext,
  };

  const prompts = buildEvaluateAndNextPrompts({
    ctx,
    history,
    userAnswer: params.answer,
  });
  const aiResult = await generateAiJson<EvaluateAndNextOutput>(prompts);

  const nextIndex = turns.length + 1;
  const [userTurn] = await db
    .insert(trainingTurns)
    .values({
      sessionId: session.id,
      turnIndex: nextIndex,
      role: "user",
      content: params.answer,
      inputMode: params.inputMode || "text",
      evaluationJson: aiResult.evaluation,
    })
    .returning();

  const [assistantTurn] = await db
    .insert(trainingTurns)
    .values({
      sessionId: session.id,
      turnIndex: nextIndex + 1,
      role: "assistant",
      content: aiResult.nextMessage,
      inputMode: "text",
      questionPayload: aiResult.nextQuestionPayload || { type: "open" },
    })
    .returning();

  return {
    session,
    userTurn,
    assistantTurn,
    evaluation: session.isExamMode ? null : aiResult.evaluation,
  };
}

export async function generateTrainingHint(sessionId: number) {
  const db = getDb();
  const [session] = await db
    .select()
    .from(trainingSessions)
    .where(eq(trainingSessions.id, sessionId))
    .limit(1);

  if (!session) throw new Error("Сессия не найдена.");
  if (session.isExamMode) {
    throw new Error("В режиме экзамена подсказки отключены.");
  }

  const turns = await db
    .select()
    .from(trainingTurns)
    .where(eq(trainingTurns.sessionId, sessionId))
    .orderBy(asc(trainingTurns.turnIndex));

  const lastAssistant = [...turns].reverse().find((t) => t.role === "assistant");
  const prompts = buildHintPrompts({
    ctx: {
      direction: session.direction as "sales" | "interview",
      topic: session.topic,
      subFormat: session.subFormat,
      industryOrDomain: session.industryOrDomain,
      resolvedDifficulty: session.resolvedDifficulty,
    },
    lastQuestion: lastAssistant?.content || session.topic,
  });

  const result = await generateAiJson<{ hint: string }>(prompts);
  return result.hint;
}

export async function finishTrainingSession(sessionId: number) {
  const db = getDb();
  const [session] = await db
    .select()
    .from(trainingSessions)
    .where(eq(trainingSessions.id, sessionId))
    .limit(1);

  if (!session) throw new Error("Сессия не найдена.");

  const turns = await db
    .select()
    .from(trainingTurns)
    .where(eq(trainingTurns.sessionId, sessionId))
    .orderBy(asc(trainingTurns.turnIndex));

  if (session.status === "completed" && session.summaryJson) {
    return { session, turns };
  }

  const userScores = turns
    .filter((t) => t.role === "user" && t.evaluationJson?.score !== undefined)
    .map((t) => t.evaluationJson!.score);

  const finalScore =
    userScores.length > 0
      ? Math.round(userScores.reduce((a, b) => a + b, 0) / userScores.length)
      : 0;

  let summary: SummaryPayload = {
    strengths: ["Ответы не были отправлены до завершения сессии."],
    weaknesses: ["Пройдите хотя бы один вопрос для детального разбора."],
    recommendations: ["Начните новую тренировку и ответьте на 2–3 вопроса."],
  };

  if (userScores.length > 0) {
    const prompts = buildFinishSummaryPrompts({
      ctx: {
        direction: session.direction as "sales" | "interview",
        topic: session.topic,
        subFormat: session.subFormat,
        industryOrDomain: session.industryOrDomain,
        resolvedDifficulty: session.resolvedDifficulty,
      },
      turns,
    });
    summary = await generateAiJson<SummaryPayload>(prompts);
  }

  const [updated] = await db
    .update(trainingSessions)
    .set({
      status: "completed",
      finalScore,
      summaryJson: summary,
      completedAt: new Date(),
    })
    .where(eq(trainingSessions.id, sessionId))
    .returning();

  return { session: updated, turns };
}
