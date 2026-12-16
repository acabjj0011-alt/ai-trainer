import {
  handleTelegramUpdate,
  type TelegramUpdate,
} from "../src/lib/telegram/handler";

async function poll() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    console.error("TELEGRAM_BOT_TOKEN is not set in environment.");
    process.exit(1);
  }

  let offset = 0;
  console.log("SkillForge Telegram polling started...");

  while (true) {
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${token}/getUpdates?timeout=25&offset=${offset}`
      );
      const data = (await res.json()) as {
        ok: boolean;
        result?: TelegramUpdate[];
      };

      if (data.ok && Array.isArray(data.result)) {
        for (const update of data.result) {
          offset = update.update_id + 1;
          await handleTelegramUpdate(update);
        }
      }
    } catch (err) {
      console.error("Polling error:", err);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

poll();
