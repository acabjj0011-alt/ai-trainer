# SkillForge AI — Тренажёр профессиональных навыков

Полноценная платформа (веб-приложение + Telegram-бот) для тренировки навыков продаж/маркетинга и подготовки к профессиональным собеседованиям с 100-балльной оценкой AI.

## Основные возможности

### 1. Тренажёр продаж и маркетинга (`/trainer/sales`)
- **12 методик:** `PAS`, `AIDA`, `BAB`, `4P`, `4U`, `FAB`, `ACCA`, `PASTOR`, `QUEST`, `SLAP`, `STAR`, `HSO`.
- **4 формата:** симуляция общения с клиентом, отработка возражений, составление продающих текстов, презентация товаров и услуг.
- **4 характера клиента:** скептичный, агрессивный, сомневающийся, заинтересованный.
- **Собственные сценарии** (`/scenarios`) с описанием продукта, целевой аудитории и целей.
- Проверка соблюдения этапов методики и эталонный улучшенный вариант ответа.

### 2. Подготовка к собеседованиям (`/trainer/interview`)
- **5 форматов:** свободный ответ, тест с вариантами, симуляция интервью с уточняющими вопросами, практические кейсы, поиск и исправление ошибок.
- **Подготовка по конкретной вакансии:** вставка текста вакансии с автоматическим разбором требований и формированием вопросов.

### 3. Общий функционал
- Серверный AI-движок (Google Gemini + резервный Groq) с сохранением контекста.
- Текстовые и голосовые ответы (Web Speech API в браузере, Gemini Audio в Telegram).
- 100-балльная оценка по критериям, дашборд прогресса (`/dashboard`), история (`/history`), адаптивная сложность, работа над ошибками, персональный AI-план обучения (`/learning-plan`), режим экзамена с таймером, база знаний (`/knowledge`), светлая и тёмная темы.

### 4. Telegram-бот и интеграция с конструктором резюме
- **Кнопочный Telegram-бот** (`/api/telegram/webhook` и локальный `npm run telegram:poll`): управление через inline-кнопки без текстовых команд, поддержка текста, голоса и deep-link `h_<code>`.
- **Открытое API** `POST /api/external/resume-handoff`: принимает `targetRole`, `matchScore`, `missingSkills`, `vacancyText` и возвращает короткие ссылки `webUrl` (`/start/{code}`) и `telegramUrl`.

---

## Локальный запуск

1. Установите зависимости:
   ```bash
   npm install
   ```
2. Скопируйте `.env.example` в `.env.local` и заполните переменные:
   ```env
   DATABASE_URL=postgresql://...
   SESSION_SECRET=your-random-secret
   GEMINI_API_KEY=your-gemini-key
   GEMINI_MODEL=gemini-2.5-flash
   GROQ_API_KEY=optional-groq-key
   TELEGRAM_BOT_TOKEN=optional-bot-token
   TELEGRAM_BOT_USERNAME=your_bot_username
   TELEGRAM_WEBHOOK_SECRET=optional-webhook-secret
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```
3. Примените схему базы данных к Neon PostgreSQL:
   ```bash
   npm run db:push
   ```
4. Запустите веб-приложение:
   ```bash
   npm run dev
   ```
5. (Опционально) Запустите Telegram-бота локально в режиме polling:
   ```bash
   npm run telegram:poll
   ```

---

## Деплой на Vercel

1. Импортируйте репозиторий в Vercel.
2. Добавьте все переменные окружения из `.env.example` в **Project Settings → Environment Variables** (`NEXT_PUBLIC_APP_URL` укажите как URL вашего Vercel-проекта).
3. Выполните деплой.
4. Зарегистрируйте Telegram Webhook (один раз через `curl` или браузер):
   ```bash
   curl -X POST "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook" \
     -H "Content-Type: application/json" \
     -d '{"url":"https://<YOUR_DOMAIN>/api/telegram/webhook","secret_token":"<TELEGRAM_WEBHOOK_SECRET>"}'
   ```
