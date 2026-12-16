import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { submitTrainingTurn } from "@/lib/trainings";

export async function POST(
  request: Request,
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

  const body = await request.json().catch(() => null);
  const answer = typeof body?.answer === "string" ? body.answer.trim() : "";
  const inputMode =
    body?.inputMode === "voice" || body?.inputMode === "choice"
      ? body.inputMode
      : "text";

  if (!answer) {
    return NextResponse.json(
      { error: "Введите ответ перед отправкой." },
      { status: 400 }
    );
  }

  try {
    const result = await submitTrainingTurn({
      sessionId,
      answer,
      inputMode,
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/trainings/[id]/turn error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Не удалось обработать ответ.",
      },
      { status: 500 }
    );
  }
}
