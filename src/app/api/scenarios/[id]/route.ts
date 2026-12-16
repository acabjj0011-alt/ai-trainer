import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { customScenarios } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "База данных не настроена." },
      { status: 503 }
    );
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Требуется авторизация." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const scenarioId = Number(id);
  if (!Number.isInteger(scenarioId) || scenarioId <= 0) {
    return NextResponse.json({ error: "Некорректный ID." }, { status: 400 });
  }

  const db = getDb();
  await db
    .delete(customScenarios)
    .where(
      and(
        eq(customScenarios.id, scenarioId),
        eq(customScenarios.userId, user.id)
      )
    );

  return NextResponse.json({ ok: true });
}
