import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { users } from "@/db/schema";
import {
  createSessionToken,
  hashPassword,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "База данных (DATABASE_URL) не настроена." },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const email =
    typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password =
    typeof body?.password === "string" ? body.password : "";
  const name =
    typeof body?.name === "string" && body.name.trim()
      ? body.name.trim()
      : email.split("@")[0] || "Пользователь";

  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { error: "Укажите корректный email." },
      { status: 400 }
    );
  }
  if (password.length < 6) {
    return NextResponse.json(
      { error: "Пароль должен содержать минимум 6 символов." },
      { status: 400 }
    );
  }

  const db = getDb();
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing) {
    return NextResponse.json(
      { error: "Пользователь с таким email уже зарегистрирован." },
      { status: 409 }
    );
  }

  const [created] = await db
    .insert(users)
    .values({
      email,
      passwordHash: hashPassword(password),
      name,
      preferredTheme: "system",
    })
    .returning({
      id: users.id,
      email: users.email,
      name: users.name,
      preferredTheme: users.preferredTheme,
    });

  const token = await createSessionToken(created.id);
  const response = NextResponse.json({ user: created }, { status: 201 });
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
