import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

export interface SummaryPayload {
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  frameworkChecklist?: Array<{
    step: string;
    passed: boolean;
    note: string;
  }>;
}

export interface QuestionPayload {
  type: "open" | "quiz" | "case" | "bugfix";
  options?: string[];
  correctOptionIndex?: number;
  codeOrTextWithBugs?: string;
  caseContext?: string;
}

export interface EvaluationPayload {
  score: number;
  criteria: Array<{
    name: string;
    score: number;
    comment: string;
  }>;
  feedback: string;
  improvedAnswer: string;
  frameworkCheck?: Array<{
    step: string;
    passed: boolean;
    note: string;
  }>;
}

export interface LearningPlanPayload {
  summary: string;
  focusSkills: string[];
  days: Array<{
    day: number;
    title: string;
    direction: "sales" | "interview";
    topic: string;
    format: string;
    taskDescription: string;
  }>;
}

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").unique(),
  passwordHash: text("password_hash"),
  name: text("name").notNull(),
  telegramChatId: text("telegram_chat_id").unique(),
  preferredTheme: text("preferred_theme").notNull().default("system"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const customScenarios = pgTable("custom_scenarios", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  direction: text("direction").notNull(), // 'sales' | 'interview'
  title: text("title").notNull(),
  industryOrDomain: text("industry_or_domain").notNull(),
  frameworkOrFormat: text("framework_or_format").notNull(),
  productDescription: text("product_description").notNull(),
  targetAudience: text("target_audience").notNull(),
  clientPersona: text("client_persona"),
  difficulty: text("difficulty").notNull().default("middle"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const resumeHandoffs = pgTable("resume_handoffs", {
  id: serial("id").primaryKey(),
  shortCode: varchar("short_code", { length: 16 }).notNull().unique(),
  targetRole: text("target_role").notNull(),
  matchScore: integer("match_score").notNull(),
  missingSkills: jsonb("missing_skills").$type<string[]>().notNull(),
  vacancyText: text("vacancy_text").notNull(),
  candidateName: text("candidate_name"),
  externalUserId: text("external_user_id"),
  usedCount: integer("used_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const trainingSessions = pgTable("training_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  telegramChatId: text("telegram_chat_id"),
  handoffId: integer("handoff_id").references(() => resumeHandoffs.id, {
    onDelete: "set null",
  }),
  customScenarioId: integer("custom_scenario_id").references(
    () => customScenarios.id,
    { onDelete: "set null" }
  ),
  direction: text("direction").notNull(), // 'sales' | 'interview'
  topic: text("topic").notNull(),
  subFormat: text("sub_format").notNull(),
  industryOrDomain: text("industry_or_domain").notNull(),
  clientPersona: text("client_persona"),
  difficulty: text("difficulty").notNull(),
  resolvedDifficulty: text("resolved_difficulty").notNull(),
  isExamMode: boolean("is_exam_mode").notNull().default(false),
  timeLimitSeconds: integer("time_limit_seconds"),
  vacancyContext: text("vacancy_context"),
  status: text("status").notNull().default("active"), // 'active' | 'completed'
  finalScore: integer("final_score"),
  summaryJson: jsonb("summary_json").$type<SummaryPayload>(),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

export const trainingTurns = pgTable("training_turns", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id")
    .references(() => trainingSessions.id, { onDelete: "cascade" })
    .notNull(),
  turnIndex: integer("turn_index").notNull(),
  role: text("role").notNull(), // 'assistant' | 'user'
  content: text("content").notNull(),
  inputMode: text("input_mode").notNull().default("text"), // 'text' | 'voice' | 'choice'
  questionPayload: jsonb("question_payload").$type<QuestionPayload>(),
  evaluationJson: jsonb("evaluation_json").$type<EvaluationPayload>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const learningPlans = pgTable("learning_plans", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  goal: text("goal").notNull(),
  planJson: jsonb("plan_json").$type<LearningPlanPayload>().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
