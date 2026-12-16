import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { finishTrainingSession } from "@/lib/trainings";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "База данных не настроена." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const sessionId = Number(id);
  if (!Number.isInteger(sessionId) || sessionId <= 0) {
    return NextResponse.json({ error: "Некорректный ID." }, { status: 400 });
  }

  try {
    const result = await finishTrainingSession(sessionId);
    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/trainings/[id]/finish error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Не удалось завершить тренировку.",
      },
      { status: 500 }
    );
  }
}
