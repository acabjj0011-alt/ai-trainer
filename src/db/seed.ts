import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "./index";
import { users } from "./schema";
import { hashPassword } from "@/lib/auth";

export async function ensureDemoUser() {
  if (!isDatabaseConfigured()) return null;
  const db = getDb();
  const demoEmail = "demo@skillforge.ai";

  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.email, demoEmail))
    .limit(1);

  if (existing) return existing;

  const [created] = await db
    .insert(users)
    .values({
      email: demoEmail,
      passwordHash: hashPassword("demo1234"),
      name: "Демо-пользователь",
      preferredTheme: "system",
    })
    .returning();

  return created;
}
