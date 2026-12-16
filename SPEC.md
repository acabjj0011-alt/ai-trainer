# SPEC — Техническая архитектура SkillForge AI

## 1. Технологический стек
- **Фреймворк:** Next.js (App Router, TypeScript) — единый full-stack проект (UI + Server Actions / Route Handlers) для мгновенного деплоя на Vercel.
- **Стилизация и UI:** Tailwind CSS v4, CSS-переменные для светлой и тёмной тем (`next-themes` или собственный провайдер с `data-theme`), `lucide-react`, плавная анимация без перегруза.
- **Графики:** лёгкие кастомные SVG/Canvas графики или `recharts` для дашборда прогресса.
- **База данных:** PostgreSQL (Neon Serverless, `@neondatabase/serverless`) + **Drizzle ORM** (`drizzle-orm`, `drizzle-kit`).
- **Аутентификация:** cookie-сессии на базе JWT (`jose`, `HttpOnly`, `SameSite=Lax`) + хеширование паролей (`bcryptjs` или Web Crypto `scrypt`) + поддержка быстрого демо-входа/регистрации.
- **AI-слой (серверный):**
  - Основной провайдер: **Google Gemini** (`@google/genai`, модель `gemini-2.5-flash` / конфигурируемая через `GEMINI_MODEL`).
  - Резервный бесплатный провайдер: **Groq** (`groq-sdk`, `llama-3.3-70b-versatile`) при наличии `GROQ_API_KEY`.
  - Строгий JSON-вывод (Structured Outputs / JSON Schema) для оценок, тестов, разборов вакансий и учебных планов.
- **Голос (STT):**
  - В браузере: `SpeechRecognition` / `webkitSpeechRecognition` (Web Speech API, `ru-RU` / `en-US`) с отображением транскрипта в реальном времени и возможностью редактирования перед отправкой.
  - В Telegram: загрузка voice-файла (`getFile`) и передача аудио в Gemini multimodal для транскрибации и оценки.
- **Telegram-бот:** прямой Telegram Bot API через `fetch` (без тяжёлых long-lived процессов), работающий через `POST /api/telegram/webhook` на Vercel и поддерживающий локальный `scripts/telegram-polling.ts` для разработки.

---

## 2. Структура проекта
```text
d:\Timur\ai-trainer\
├── PRD.md
├── SPEC.md
├── TASKS.md
├── drizzle.config.ts
├── next.config.ts
├── package.json
├── src/
│   ├── app/
│   │   ├── layout.tsx                 # Корневой layout, провайдер темы и навигация
│   │   ├── page.tsx                   # Главная страница / обзор направлений
│   │   ├── auth/                      # Вход и регистрация
│   │   ├── trainer/
│   │   │   ├── sales/page.tsx         # Конфигуратор и сессия: Продажи и маркетинг
│   │   │   ├── interview/page.tsx     # Конфигуратор и сессия: Собеседования
│   │   │   └── session/[id]/page.tsx  # Активная/завершённая тренировка (диалог, тест, кейс, экзамен, голос)
│   │   ├── start/[code]/page.tsx      # Точка входа по короткой ссылке из конструктора резюме
│   │   ├── dashboard/page.tsx         # Дашборд статистики, графики, слабые темы, работа над ошибками
│   │   ├── history/page.tsx           # История всех тренировок и детальный просмотр
│   │   ├── scenarios/page.tsx         # Собственные сценарии пользователя
│   │   ├── learning-plan/page.tsx     # Персональный AI-план обучения
│   │   ├── knowledge/page.tsx         # База знаний (12 методик, форматы, примеры)
│   │   ├── profile/page.tsx           # Личный кабинет, настройки, тема, привязка Telegram
│   │   └── api/
│   │       ├── auth/                  # register, login, logout, me
│   │       ├── trainings/             # create, [id], [id]/turn, [id]/hint, [id]/finish
│   │       ├── scenarios/             # CRUD собственных сценариев
│   │       ├── dashboard/             # агрегированная статистика и графики
│   │       ├── learning-plan/         # генерация и получение плана обучения
│   │       ├── external/
│   │       │   └── resume-handoff/route.ts  # Открытое API для конструктора резюме
│   │       └── telegram/
│   │           └── webhook/route.ts   # Webhook Telegram-бота (inline-кнопки + голос)
│   ├── db/
│   │   ├── index.ts                   # Подключение к Neon PostgreSQL
│   │   ├── schema.ts                  # Drizzle-схема таблиц
│   │   └── seed.ts                    # Начальное наполнение базы знаний и пресетов
│   ├── lib/
│   │   ├── ai/
│   │   │   ├── client.ts              # Обёртка Gemini + Groq с retry и JSON-парсингом
│   │   │   ├── prompts.ts             # Промпты для 12 методик, 5 форматов, оценки и планов
│   │   │   └── frameworks.ts          # Справочник 12 методик продаж и направлений интервью
│   │   ├── auth.ts                    # JWT-сессии и хеширование паролей
│   │   ├── adaptive.ts                # Расчёт адаптивной сложности по истории
│   │   └── telegram/
│   │       ├── api.ts                 # Отправка сообщений, editMessageText, answerCallbackQuery
│   │       └── handler.ts             # Конечный автомат кнопочного интерфейса бота
│   └── components/                    # Переиспользуемые UI-компоненты (без шаблонного дизайна)
└── scripts/
    └── telegram-polling.ts            # Локальный запуск Telegram-бота без публичного URL
```

---

## 3. Схема базы данных (PostgreSQL / Drizzle ORM)

### 3.1. `users`
- `id` (serial PK)
- `email` (text, unique, nullable — для пользователей, пришедших только через Telegram)
- `passwordHash` (text, nullable)
- `name` (text)
- `telegramChatId` (text, unique, nullable)
- `preferredTheme` (text: `'light' | 'dark' | 'system'`)
- `createdAt` (timestamp)

### 3.2. `custom_scenarios`
- `id` (serial PK)
- `userId` (integer FK -> `users.id`)
- `direction` (text: `'sales' | 'interview'`)
- `title` (text)
- `industryOrDomain` (text)
- `frameworkOrFormat` (text)
- `productDescription` (text)
- `targetAudience` (text)
- `clientPersona` (text, nullable)
- `difficulty` (text)
- `createdAt` (timestamp)

### 3.3. `resume_handoffs`
- `id` (serial PK)
- `shortCode` (varchar(16), unique, indexed)
- `targetRole` (text)
- `matchScore` (integer)
- `missingSkills` (jsonb `string[]`)
- `vacancyText` (text)
- `candidateName` (text, nullable)
- `externalUserId` (text, nullable)
- `usedCount` (integer, default 0)
- `createdAt` (timestamp)

### 3.4. `training_sessions`
- `id` (serial PK)
- `userId` (integer FK -> `users.id`, nullable for guest/handoff until claimed)
- `telegramChatId` (text, nullable)
- `handoffId` (integer FK -> `resume_handoffs.id`, nullable)
- `customScenarioId` (integer FK -> `custom_scenarios.id`, nullable)
- `direction` (text: `'sales' | 'interview'`)
- `topic` (text — методика или специализация)
- `subFormat` (text — симуляция, возражения, текст, тест, кейс, поиск ошибок и т.д.)
- `industryOrDomain` (text)
- `clientPersona` (text, nullable)
- `difficulty` (text: `'junior' | 'middle' | 'senior' | 'adaptive'`)
- `resolvedDifficulty` (text: `'junior' | 'middle' | 'senior'`)
- `isExamMode` (boolean, default false)
- `timeLimitSeconds` (integer, nullable)
- `vacancyContext` (text, nullable)
- `status` (text: `'active' | 'completed'`)
- `finalScore` (integer, nullable — 0..100)
- `summaryJson` (jsonb: `{ strengths: string[], weaknesses: string[], recommendations: string[], frameworkChecklist?: ... }`)
- `startedAt`, `completedAt` (timestamp)

### 3.5. `training_turns`
- `id` (serial PK)
- `sessionId` (integer FK -> `training_sessions.id`)
- `turnIndex` (integer)
- `role` (text: `'assistant' | 'user'`)
- `content` (text)
- `inputMode` (text: `'text' | 'voice' | 'choice'`)
- `questionPayload` (jsonb, nullable — для тестовых вариантов, кода/текста с ошибками, этапов кейса)
- `evaluationJson` (jsonb, nullable — `{ score: number, criteria: { name: string, score: number, comment: string }[], feedback: string, improvedAnswer: string, frameworkCheck?: { step: string, passed: boolean, note: string }[] }`)
- `createdAt` (timestamp)

### 3.6. `learning_plans`
- `id` (serial PK)
- `userId` (integer FK -> `users.id`)
- `goal` (text)
- `planJson` (jsonb — структурированные недели/дни, фокус-навыки, рекомендуемые тренировки)
- `createdAt` (timestamp)

---

## 4. Ключевые API-контракты

### 4.1. Тренировки (`/api/trainings`)
- `POST /api/trainings`: создаёт сессию по параметрам (или по `handoffCode` / `customScenarioId` / `mistakeReviewFromSessionId`), вычисляет `resolvedDifficulty` через `adaptive.ts`, генерирует первый вопрос/сценарий/тест/ошибочный кейс через AI и возвращает сессию + первый ход.
- `POST /api/trainings/[id]/turn`: принимает ответ пользователя (`content`, `inputMode`), сохраняет в `training_turns`, отправляет контекст всей сессии в AI, получает оценку (0–100, критерии, проверка методики, улучшенный ответ) + следующий уточняющий вопрос (или следующий шаг), сохраняет и возвращает результат. В режиме экзамена скрывает промежуточную оценку до завершения.
- `POST /api/trainings/[id]/hint`: генерирует контекстную подсказку по текущему вопросу (запрещено если `isExamMode === true`).
- `POST /api/trainings/[id]/finish`: агрегирует все ходы сессии, формирует итоговый отчёт (средний балл 0–100, сильные/слабые стороны, рекомендации), переводит статус в `completed`.

### 4.2. Внешний конструктор резюме (`/api/external/resume-handoff`)
- `POST /api/external/resume-handoff`:
  - Body: `{ targetRole, matchScore, missingSkills, vacancyText, candidateName?, externalUserId? }`
  - Response `201`: `{ handoffId, shortCode, webUrl, telegramUrl }`
- `GET /api/external/resume-handoff?code=...`: возвращает данные handoff для предзаполнения и мгновенного старта тренировки.

### 4.3. Telegram Webhook (`/api/telegram/webhook`)
- Принимает `Update` от Telegram.
- Обрабатывает:
  - `/start` (включая `/start h_<code>` для deep-link из конструктора резюме) — сразу показывает приветствие и inline-кнопки выбора без необходимости вводить текстовые команды дальше;
  - `callback_query` (`dir:sales`, `dir:interview`, `skill:...`, `hint`, `next`, `finish`, `custom`, `ans:...` для тестов);
  - `message.text` и `message.voice` (во время активной тренировки).

---

## 5. Переменные окружения
```env
DATABASE_URL=               # Neon PostgreSQL connection string
SESSION_SECRET=             # Секрет подписи JWT-сессий
GEMINI_API_KEY=             # Google Gemini API key
GEMINI_MODEL=gemini-2.5-flash
GROQ_API_KEY=               # Опциональный резервный провайдер
TELEGRAM_BOT_TOKEN=         # Токен бота от @BotFather
TELEGRAM_BOT_USERNAME=      # Username бота без @ (для deep-link ссылок)
TELEGRAM_WEBHOOK_SECRET=    # Секрет проверки заголовка X-Telegram-Bot-Api-Secret-Token
NEXT_PUBLIC_APP_URL=        # Базовый URL на Vercel (для генерации коротких ссылок)
```
