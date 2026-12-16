import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { trainingSessions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      authenticated: false,
      stats: null,
    });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({
      authenticated: false,
      stats: null,
    });
  }

  const db = getDb();
  const sessions = await db
    .select()
    .from(trainingSessions)
    .where(eq(trainingSessions.userId, user.id))
    .orderBy(desc(trainingSessions.startedAt))
    .limit(100);

  const completed = sessions.filter(
    (s) => s.status === "completed" && typeof s.finalScore === "number"
  );

  const avgScore =
    completed.length > 0
      ? Math.round(
          completed.reduce((acc, s) => acc + (s.finalScore || 0), 0) /
            completed.length
        )
      : 0;

  const bestScore =
    completed.length > 0
      ? Math.max(...completed.map((s) => s.finalScore || 0))
      : 0;

  const trend = [...completed]
    .slice(0, 12)
    .reverse()
    .map((s) => ({
      id: s.id,
      label: s.topic,
      score: s.finalScore || 0,
      date: s.completedAt || s.startedAt,
    }));

  const topicMap = new Map<
    string,
    { direction: "sales" | "interview"; subFormat: string; scores: number[] }
  >();
  for (const s of completed) {
    const entry = topicMap.get(s.topic) || {
      direction: s.direction as "sales" | "interview",
      subFormat: s.subFormat,
      scores: [],
    };
    entry.scores.push(s.finalScore || 0);
    topicMap.set(s.topic, entry);
  }

  const topicBreakdown = Array.from(topicMap.entries()).map(([topic, info]) => {
    const avg = Math.round(
      info.scores.reduce((a, b) => a + b, 0) / info.scores.length
    );
    return {
      topic,
      direction: info.direction,
      subFormat: info.subFormat,
      attempts: info.scores.length,
      avgScore: avg,
    };
  });

  const weakTopics = topicBreakdown
    .filter((t) => t.avgScore < 75)
    .sort((a, b) => a.avgScore - b.avgScore);

  const strengthsSet = new Set<string>();
  const weaknessesSet = new Set<string>();
  for (const s of completed.slice(0, 10)) {
    s.summaryJson?.strengths?.forEach((st) => strengthsSet.add(st));
    s.summaryJson?.weaknesses?.forEach((wk) => weaknessesSet.add(wk));
  }

  return NextResponse.json({
    authenticated: true,
    stats: {
      totalSessions: sessions.length,
      completedSessions: completed.length,
      avgScore,
      bestScore,
      trend,
      topicBreakdown,
      weakTopics,
      strengths: Array.from(strengthsSet).slice(0, 5),
      weaknesses: Array.from(weaknessesSet).slice(0, 5),
    },
  });
}
