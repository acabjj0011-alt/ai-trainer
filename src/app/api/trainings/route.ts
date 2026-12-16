import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { trainingSessions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { createTrainingSession } from "@/lib/trainings";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ sessions: [] });
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ sessions: [] });
  }

  const db = getDb();
  const sessions = await db
    .select()
    .from(trainingSessions)
    .where(eq(trainingSessions.userId, user.id))
    .orderBy(desc(trainingSessions.startedAt))
    .limit(50);

  return NextResponse.json({ sessions });
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "База данных (DATABASE_URL) не настроена." },
      { status: 503 }
    );
  }

  try {
    const user = await getCurrentUser();
    const body = await request.json().catch(() => null);

    const direction =
      body?.direction === "sales" || body?.direction === "interview"
        ? body.direction
        : null;
    const topic = typeof body?.topic === "string" ? body.topic.trim() : "";
    const subFormat =
      typeof body?.subFormat === "string" ? body.subFormat.trim() : "";
    const industryOrDomain =
      typeof body?.industryOrDomain === "string"
        ? body.industryOrDomain.trim()
        : "Общее направление";

    if (!direction || !topic || !subFormat) {
      return NextResponse.json(
        { error: "Укажите направление, тему/методику и формат тренировки." },
        { status: 400 }
      );
    }

    const result = await createTrainingSession({
      userId: user?.id ?? null,
      direction,
      topic,
      subFormat,
      industryOrDomain,
      clientPersona:
        typeof body?.clientPersona === "string" ? body.clientPersona : null,
      difficulty:
        typeof body?.difficulty === "string" ? body.difficulty : "middle",
      isExamMode: Boolean(body?.isExamMode),
      timeLimitSeconds:
        typeof body?.timeLimitSeconds === "number"
          ? body.timeLimitSeconds
          : null,
      vacancyContext:
        typeof body?.vacancyContext === "string" ? body.vacancyContext : null,
      customScenarioId:
        typeof body?.customScenarioId === "number"
          ? body.customScenarioId
          : null,
      handoffCode:
        typeof body?.handoffCode === "string" ? body.handoffCode : null,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("POST /api/trainings error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Не удалось создать тренировку.",
      },
      { status: 500 }
    );
  }
}
