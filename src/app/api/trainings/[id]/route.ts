import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { trainingSessions, trainingTurns } from "@/db/schema";

export async function GET(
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

  const db = getDb();
  const [session] = await db
    .select()
    .from(trainingSessions)
    .where(eq(trainingSessions.id, sessionId))
    .limit(1);

  if (!session) {
    return NextResponse.json({ error: "Сессия не найдена." }, { status: 404 });
  }

  const turns = await db
    .select()
    .from(trainingTurns)
    .where(eq(trainingTurns.sessionId, sessionId))
    .orderBy(asc(trainingTurns.turnIndex));

  const safeTurns =
    session.isExamMode && session.status === "active"
      ? turns.map((t) => ({ ...t, evaluationJson: null }))
      : turns;

  return NextResponse.json({ session, turns: safeTurns });
}
