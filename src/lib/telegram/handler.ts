import { and, desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { trainingSessions, users } from "@/db/schema";
import { transcribeAudioWithGemini } from "@/lib/ai/client";
import { SALES_FRAMEWORKS } from "@/lib/ai/frameworks";
import {
  createTrainingSession,
  finishTrainingSession,
  generateTrainingHint,
  submitTrainingTurn,
} from "@/lib/trainings";
import {
  answerCallbackQuery,
  downloadVoiceAsBase64,
  editMessageText,
  sendMessage,
  type InlineKeyboardMarkup,
} from "./api";

export interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    chat: { id: number; first_name?: string };
    text?: string;
    voice?: { file_id: string };
  };
  callback_query?: {
    id: string;
    data?: string;
    message?: { message_id: number; chat: { id: number } };
  };
}

const INTERVIEW_QUICK_SKILLS = [
  "Frontend (React / Next.js)",
  "Backend (Node.js / Python)",
  "Product Manager",
  "Data Analyst (SQL / BI)",
  "QA Engineer",
  "B2B Sales Manager",
];

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function mainMenuKeyboard(): InlineKeyboardMarkup {
  return {
    inline_keyboard: [
      [
        { text: "📈 Продажи и маркетинг", callback_data: "dir:sales" },
        { text: "💼 Собеседования", callback_data: "dir:interview" },
      ],
      [{ text: "✍️ Своя тема тренировки", callback_data: "custom_topic" }],
    ],
  };
}

function salesSkillsKeyboard(): InlineKeyboardMarkup {
  const rows: InlineKeyboardMarkup["inline_keyboard"] = [];
  for (let i = 0; i < SALES_FRAMEWORKS.length; i += 3) {
    rows.push(
      SALES_FRAMEWORKS.slice(i, i + 3).map((fw) => ({
        text: fw.code,
        callback_data: `skill:sales:${fw.code}`,
      }))
    );
  }
  rows.push([{ text: "⬅️ Главное меню", callback_data: "act:menu" }]);
  return { inline_keyboard: rows };
}

function interviewSkillsKeyboard(): InlineKeyboardMarkup {
  const rows = INTERVIEW_QUICK_SKILLS.map((skill, idx) => [
    { text: skill, callback_data: `skill:interview:${idx}` },
  ]);
  rows.push([{ text: "⬅️ Главное меню", callback_data: "act:menu" }]);
  return { inline_keyboard: rows };
}

function sessionActionsKeyboard(): InlineKeyboardMarkup {
  return {
    inline_keyboard: [
      [
        { text: "💡 Подсказка", callback_data: "act:hint" },
        { text: "➡️ Следующий вопрос", callback_data: "act:next" },
      ],
      [
        { text: "🏁 Завершить с итогами", callback_data: "act:finish" },
        { text: "🔄 Сменить тему", callback_data: "act:menu" },
      ],
    ],
  };
}

async function ensureTelegramUser(chatId: string, firstName?: string) {
  const db = getDb();
  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.telegramChatId, chatId))
    .limit(1);
  if (existing) return existing;

  const [created] = await db
    .insert(users)
    .values({
      telegramChatId: chatId,
      name: firstName || `Telegram ${chatId}`,
      preferredTheme: "system",
    })
    .returning();
  return created;
}

async function getActiveTelegramSession(chatId: string) {
  const db = getDb();
  const [session] = await db
    .select()
    .from(trainingSessions)
    .where(
      and(
        eq(trainingSessions.telegramChatId, chatId),
        eq(trainingSessions.status, "active")
      )
    )
    .orderBy(desc(trainingSessions.startedAt))
    .limit(1);
  return session || null;
}

async function startBotTraining(params: {
  chatId: string;
  userId: number;
  direction: "sales" | "interview";
  topic: string;
  subFormat: string;
  handoffCode?: string;
}) {
  const db = getDb();
  const active = await getActiveTelegramSession(params.chatId);
  if (active) {
    await db
      .update(trainingSessions)
      .set({ status: "completed", completedAt: new Date() })
      .where(eq(trainingSessions.id, active.id));
  }

  const { session, firstTurn } = await createTrainingSession({
    userId: params.userId,
    telegramChatId: params.chatId,
    direction: params.direction,
    topic: params.topic,
    subFormat: params.subFormat,
    industryOrDomain:
      params.direction === "sales" ? "B2B и услуги" : "Профессиональный отбор",
    clientPersona: params.direction === "sales" ? "skeptical" : null,
    difficulty: "adaptive",
    handoffCode: params.handoffCode || null,
  });

  const header = `<b>Тренировка: ${escapeHtml(session.topic)}</b>\n\n`;
  await sendMessage(
    params.chatId,
    `${header}${escapeHtml(firstTurn.content)}\n\n<i>Ответьте текстом или голосовым сообщением.</i>`,
    sessionActionsKeyboard()
  );
}

export async function handleTelegramUpdate(update: TelegramUpdate) {
  if (!isDatabaseConfigured()) return;

  if (update.callback_query) {
    const cq = update.callback_query;
    const chatIdNum = cq.message?.chat.id;
    const messageId = cq.message?.message_id;
    if (!chatIdNum || !messageId) return;

    const chatId = String(chatIdNum);
    const data = cq.data || "";
    const user = await ensureTelegramUser(chatId);

    await answerCallbackQuery(cq.id);

    if (data === "act:menu") {
      await editMessageText(
        chatId,
        messageId,
        "<b>SkillForge AI</b>\nВыберите направление тренировки кнопками ниже:",
        mainMenuKeyboard()
      );
      return;
    }

    if (data === "dir:sales") {
      await editMessageText(
        chatId,
        messageId,
        "<b>Продажи и маркетинг</b>\nВыберите методику для тренировки:",
        salesSkillsKeyboard()
      );
      return;
    }

    if (data === "dir:interview") {
      await editMessageText(
        chatId,
        messageId,
        "<b>Подготовка к собеседованиям</b>\nВыберите специализацию:",
        interviewSkillsKeyboard()
      );
      return;
    }

    if (data === "custom_topic") {
      await sendMessage(
        chatId,
        "Отправьте текстом или голосом интересующую вас тему или описание вакансии — я сразу запущу персональную тренировку.",
        {
          inline_keyboard: [
            [{ text: "⬅️ Главное меню", callback_data: "act:menu" }],
          ],
        }
      );
      return;
    }

    if (data.startsWith("skill:sales:")) {
      const code = data.replace("skill:sales:", "");
      await sendMessage(chatId, `⏳ Готовлю сценарий по методике <b>${escapeHtml(code)}</b>...`);
      await startBotTraining({
        chatId,
        userId: user.id,
        direction: "sales",
        topic: code,
        subFormat: "simulation",
      });
      return;
    }

    if (data.startsWith("skill:interview:")) {
      const idx = Number(data.replace("skill:interview:", ""));
      const topic = INTERVIEW_QUICK_SKILLS[idx] || INTERVIEW_QUICK_SKILLS[0];
      await sendMessage(chatId, `⏳ Готовлю собеседование: <b>${escapeHtml(topic)}</b>...`);
      await startBotTraining({
        chatId,
        userId: user.id,
        direction: "interview",
        topic,
        subFormat: "simulation",
      });
      return;
    }

    const active = await getActiveTelegramSession(chatId);
    if (!active) {
      await sendMessage(
        chatId,
        "Нет активной тренировки. Выберите направление:",
        mainMenuKeyboard()
      );
      return;
    }

    if (data === "act:hint") {
      try {
        const hint = await generateTrainingHint(active.id);
        await sendMessage(
          chatId,
          `💡 <b>Подсказка:</b>\n${escapeHtml(hint)}`,
          sessionActionsKeyboard()
        );
      } catch (err) {
        await sendMessage(
          chatId,
          err instanceof Error ? err.message : "Подсказка недоступна."
        );
      }
      return;
    }

    if (data === "act:next") {
      const res = await submitTrainingTurn({
        sessionId: active.id,
        answer: "Пропускаю вопрос, задайте следующий.",
        inputMode: "choice",
      });
      await sendMessage(
        chatId,
        `➡️ <b>Следующий вопрос:</b>\n\n${escapeHtml(res.assistantTurn.content)}`,
        sessionActionsKeyboard()
      );
      return;
    }

    if (data === "act:finish") {
      const { session } = await finishTrainingSession(active.id);
      const summary = session.summaryJson;
      const report = [
        `🏁 <b>Тренировка завершена!</b>`,
        `Итоговый балл: <b>${session.finalScore ?? 0}/100</b>`,
        "",
        summary?.strengths?.length
          ? `✅ <b>Сильные стороны:</b>\n${summary.strengths.map((s) => `• ${escapeHtml(s)}`).join("\n")}`
          : "",
        summary?.weaknesses?.length
          ? `⚠️ <b>Зоны роста:</b>\n${summary.weaknesses.map((w) => `• ${escapeHtml(w)}`).join("\n")}`
          : "",
        summary?.recommendations?.length
          ? `📌 <b>Рекомендации:</b>\n${summary.recommendations.map((r) => `• ${escapeHtml(r)}`).join("\n")}`
          : "",
      ]
        .filter(Boolean)
        .join("\n\n");

      await sendMessage(chatId, report, mainMenuKeyboard());
      return;
    }
    return;
  }

  if (update.message) {
    const msg = update.message;
    const chatId = String(msg.chat.id);
    const user = await ensureTelegramUser(chatId, msg.chat.first_name);
    let text = msg.text?.trim() || "";

    if (text.startsWith("/start")) {
      const parts = text.split(/\s+/);
      const payload = parts[1] || "";
      if (payload.startsWith("h_")) {
        const code = payload.slice(2);
        await sendMessage(
          chatId,
          "⏳ Загружаю ваш профиль из конструктора резюме и готовлю тренировку по пробелам..."
        );
        await startBotTraining({
          chatId,
          userId: user.id,
          direction: "interview",
          topic: "Персональное собеседование по резюме",
          subFormat: "simulation",
          handoffCode: code,
        });
        return;
      }

      await sendMessage(
        chatId,
        "👋 <b>Добро пожаловать в SkillForge AI!</b>\nВыберите направление или свою тему с помощью кнопок ниже:",
        mainMenuKeyboard()
      );
      return;
    }

    if (msg.voice && !text) {
      try {
        const audio = await downloadVoiceAsBase64(msg.voice.file_id);
        text = await transcribeAudioWithGemini({
          base64Audio: audio.base64,
          mimeType: audio.mimeType,
        });
      } catch (err) {
        await sendMessage(
          chatId,
          err instanceof Error
            ? err.message
            : "Не удалось распознать голосовое сообщение."
        );
        return;
      }
    }

    if (!text) return;

    const active = await getActiveTelegramSession(chatId);
    if (!active) {
      await sendMessage(
        chatId,
        `⏳ Запускаю тренировку по теме: <b>${escapeHtml(text)}</b>...`
      );
      await startBotTraining({
        chatId,
        userId: user.id,
        direction: "interview",
        topic: text.slice(0, 120),
        subFormat: "simulation",
      });
      return;
    }

    const result = await submitTrainingTurn({
      sessionId: active.id,
      answer: text,
      inputMode: msg.voice ? "voice" : "text",
    });

    const evalBlock = result.evaluation
      ? [
          `📊 <b>Оценка: ${result.evaluation.score}/100</b>`,
          escapeHtml(result.evaluation.feedback),
          result.evaluation.improvedAnswer
            ? `✨ <b>Эталон:</b> ${escapeHtml(result.evaluation.improvedAnswer)}`
            : "",
        ]
          .filter(Boolean)
          .join("\n\n")
      : "";

    const replyText = [
      evalBlock,
      `➡️ <b>Следующий вопрос:</b>\n${escapeHtml(result.assistantTurn.content)}`,
    ]
      .filter(Boolean)
      .join("\n\n──────────\n\n");

    await sendMessage(chatId, replyText, sessionActionsKeyboard());
  }
}
