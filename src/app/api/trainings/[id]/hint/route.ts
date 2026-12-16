import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { generateTrainingHint } from "@/lib/trainings";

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
    const hint = await generateTrainingHint(sessionId);
    return NextResponse.json({ hint });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Не удалось получить подсказку.",
      },
      { status: 400 }
    );
  }
}
