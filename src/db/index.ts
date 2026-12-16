import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let cachedDb: ReturnType<typeof drizzleNeon<typeof schema>> | null = null;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getDb() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL is not configured");
  }
  if (!cachedDb) {
    const sql = neon(url);
    cachedDb = drizzleNeon(sql, { schema });
  }
  return cachedDb;
}

export type AppDatabase = ReturnType<typeof getDb>;
export { schema };
