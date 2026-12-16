import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(request: Request) {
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

  const body = await request.json().catch(() => null);
  const name =
    typeof body?.name === "string" && body.name.trim()
      ? body.name.trim().slice(0, 80)
      : user.name;
  const preferredTheme =
    body?.preferredTheme === "light" ||
    body?.preferredTheme === "dark" ||
    body?.preferredTheme === "system"
      ? body.preferredTheme
      : user.preferredTheme;

  const db = getDb();
  const [updated] = await db
    .update(users)
    .set({ name, preferredTheme })
    .where(eq(users.id, user.id))
    .returning({
      id: users.id,
      email: users.email,
      name: users.name,
      telegramChatId: users.telegramChatId,
      preferredTheme: users.preferredTheme,
    });

  return NextResponse.json({ user: updated });
}
