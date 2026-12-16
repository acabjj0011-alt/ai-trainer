import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { customScenarios } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ scenarios: [] });
  }
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ scenarios: [] });
  }

  const db = getDb();
  const scenarios = await db
    .select()
    .from(customScenarios)
    .where(eq(customScenarios.userId, user.id))
    .orderBy(desc(customScenarios.createdAt));

  return NextResponse.json({ scenarios });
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
      { error: "Войдите в аккаунт, чтобы сохранять сценарии." },
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const direction =
    body?.direction === "interview" ? "interview" : "sales";
  const industryOrDomain =
    typeof body?.industryOrDomain === "string"
      ? body.industryOrDomain.trim()
      : "Общая сфера";
  const frameworkOrFormat =
    typeof body?.frameworkOrFormat === "string"
      ? body.frameworkOrFormat.trim()
      : "PAS";
  const productDescription =
    typeof body?.productDescription === "string"
      ? body.productDescription.trim()
      : "";
  const targetAudience =
    typeof body?.targetAudience === "string" ? body.targetAudience.trim() : "";
  const clientPersona =
    typeof body?.clientPersona === "string" ? body.clientPersona : null;
  const difficulty =
    typeof body?.difficulty === "string" ? body.difficulty : "middle";

  if (!title || !productDescription || !targetAudience) {
    return NextResponse.json(
      { error: "Заполните название, описание продукта/задачи и аудиторию." },
      { status: 400 }
    );
  }

  const db = getDb();
  const [created] = await db
    .insert(customScenarios)
    .values({
      userId: user.id,
      direction,
      title,
      industryOrDomain,
      frameworkOrFormat,
      productDescription,
      targetAudience,
      clientPersona,
      difficulty,
    })
    .returning();

  return NextResponse.json({ scenario: created }, { status: 201 });
}
