import { and, desc, eq, isNotNull } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { trainingSessions } from "@/db/schema";

export type ResolvedDifficulty = "junior" | "middle" | "senior";

export async function resolveAdaptiveDifficulty(params: {
  userId: number | null;
  direction: "sales" | "interview";
  topic: string;
  requestedDifficulty: string;
}): Promise<ResolvedDifficulty> {
  if (
    params.requestedDifficulty === "junior" ||
    params.requestedDifficulty === "middle" ||
    params.requestedDifficulty === "senior"
  ) {
    return params.requestedDifficulty;
  }

  if (!params.userId || !isDatabaseConfigured()) {
    return "middle";
  }

  const db = getDb();
  const recent = await db
    .select({ finalScore: trainingSessions.finalScore })
    .from(trainingSessions)
    .where(
      and(
        eq(trainingSessions.userId, params.userId),
        eq(trainingSessions.direction, params.direction),
        eq(trainingSessions.status, "completed"),
        isNotNull(trainingSessions.finalScore)
      )
    )
    .orderBy(desc(trainingSessions.completedAt))
    .limit(5);

  const scores = recent
    .map((r) => r.finalScore)
    .filter((s): s is number => typeof s === "number");

  if (scores.length === 0) return "middle";

  const avg = scores.reduce((acc, v) => acc + v, 0) / scores.length;
  if (avg >= 82) return "senior";
  if (avg >= 58) return "middle";
  return "junior";
}
