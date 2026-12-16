import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import {
  learningPlans,
  trainingSessions,
  type LearningPlanPayload,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { generateAiJson } from "@/lib/ai/client";
import { buildLearningPlanPrompts } from "@/lib/ai/prompts";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ plan: null });
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ plan: null });
  }

  const db = getDb();
  const [latest] = await db
    .select()
    .from(learningPlans)
    .where(eq(learningPlans.userId, user.id))
    .orderBy(desc(learningPlans.createdAt))
    .limit(1);

  return NextResponse.json({ plan: latest || null });
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "База данных не настроена." },
      { status: 503 }
    );
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Войдите в аккаунт для генерации персонального плана." },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const goal =
    typeof body?.goal === "string" && body.goal.trim()
      ? body.goal.trim()
      : "Системно повысить навыки продаж и прохождения собеседований";

  const db = getDb();
  const recent = await db
    .select()
    .from(trainingSessions)
    .where(eq(trainingSessions.userId, user.id))
    .orderBy(desc(trainingSessions.startedAt))
    .limit(10);

  const recentStats = recent.map((s) => ({
    direction: s.direction,
    topic: s.topic,
    finalScore: s.finalScore,
    weaknesses: s.summaryJson?.weaknesses || [],
  }));

  try {
    const prompts = buildLearningPlanPrompts({ goal, recentStats });
    const planJson = await generateAiJson<LearningPlanPayload>(prompts);

    const [created] = await db
      .insert(learningPlans)
      .values({
        userId: user.id,
        goal,
        planJson,
      })
      .returning();

    return NextResponse.json({ plan: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/learning-plan error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Не удалось сгенерировать план обучения.",
      },
      { status: 500 }
    );
  }
}
