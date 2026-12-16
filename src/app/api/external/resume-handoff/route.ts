import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { resumeHandoffs } from "@/db/schema";

function generateShortCode(): string {
  return crypto.randomBytes(4).toString("hex");
}

function getBaseUrl(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export async function GET(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "База данных не настроена." },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim();
  if (!code) {
    return NextResponse.json(
      { error: "Укажите параметр code." },
      { status: 400 }
    );
  }

  const db = getDb();
  const [handoff] = await db
    .select()
    .from(resumeHandoffs)
    .where(eq(resumeHandoffs.shortCode, code))
    .limit(1);

  if (!handoff) {
    return NextResponse.json(
      { error: "Ссылка не найдена или устарела." },
      { status: 404 }
    );
  }

  return NextResponse.json({ handoff });
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "База данных не настроена." },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const targetRole =
    typeof body?.targetRole === "string" ? body.targetRole.trim() : "";
  const matchScore =
    typeof body?.matchScore === "number"
      ? Math.max(0, Math.min(100, Math.round(body.matchScore)))
      : 0;
  const missingSkills = Array.isArray(body?.missingSkills)
    ? body.missingSkills
        .filter((s: unknown): s is string => typeof s === "string" && Boolean(s.trim()))
        .map((s: string) => s.trim())
    : [];
  const vacancyText =
    typeof body?.vacancyText === "string" ? body.vacancyText.trim() : "";

  if (!targetRole || !vacancyText) {
    return NextResponse.json(
      { error: "Поля targetRole и vacancyText обязательны." },
      { status: 400 }
    );
  }

  const db = getDb();
  const shortCode = generateShortCode();

  const [created] = await db
    .insert(resumeHandoffs)
    .values({
      shortCode,
      targetRole,
      matchScore,
      missingSkills,
      vacancyText,
      candidateName:
        typeof body?.candidateName === "string"
          ? body.candidateName.trim()
          : null,
      externalUserId:
        typeof body?.externalUserId === "string"
          ? body.externalUserId.trim()
          : null,
    })
    .returning();

  const baseUrl = getBaseUrl(request);
  const webUrl = `${baseUrl}/start/${created.shortCode}`;
  const botUsername = process.env.TELEGRAM_BOT_USERNAME?.trim();
  const telegramUrl = botUsername
    ? `https://t.me/${botUsername}?start=h_${created.shortCode}`
    : null;

  return NextResponse.json(
    {
      handoffId: created.id,
      shortCode: created.shortCode,
      webUrl,
      telegramUrl,
    },
    { status: 201 }
  );
}
