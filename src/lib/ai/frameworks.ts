export interface SalesFramework {
  code: string;
  name: string;
  fullName: string;
  steps: Array<{ key: string; title: string; description: string }>;
  bestFor: string;
  example: string;
}

export const SALES_FRAMEWORKS: SalesFramework[] = [
  {
    code: "PAS",
    name: "PAS",
    fullName: "Problem – Agitate – Solve",
    steps: [
      { key: "Problem", title: "Проблема", description: "Назвать острую боль клиента." },
      { key: "Agitate", title: "Усиление", description: "Показать цену бездействия и последствия." },
      { key: "Solve", title: "Решение", description: "Предложить продукт как точное решение." },
    ],
    bestFor: "Холодные письма, отработка болей, короткие офферы",
    example: "Теряете заявки ночью (P)? Каждый упущенный лид стоит вам 5 000 ₽ и уходит к конкуренту (A). Наш AI-виджет отвечает за 10 секунд 24/7 (S).",
  },
  {
    code: "AIDA",
    name: "AIDA",
    fullName: "Attention – Interest – Desire – Action",
    steps: [
      { key: "Attention", title: "Внимание", description: "Зацепить сильным фактом или вопросом." },
      { key: "Interest", title: "Интерес", description: "Раскрыть релевантную выгоду." },
      { key: "Desire", title: "Желание", description: "Сформировать образ результата и доказательства." },
      { key: "Action", title: "Действие", description: "Чёткий следующий шаг (CTA)." },
    ],
    bestFor: "Лендинги, презентации, коммерческие предложения",
    example: "Сократите время найма вдвое (A). Наш скрининг оценивает 200 резюме за 3 минуты (I). Команды уже закрывают вакансии за 11 дней вместо 28 (D). Запишитесь на демо (A).",
  },
  {
    code: "BAB",
    name: "BAB",
    fullName: "Before – After – Bridge",
    steps: [
      { key: "Before", title: "До", description: "Текущая проблемная ситуация клиента." },
      { key: "After", title: "После", description: "Желаемое будущее без проблемы." },
      { key: "Bridge", title: "Мост", description: "Как именно ваш продукт переводит из «До» в «После»." },
    ],
    bestFor: "Сторителлинг, презентация SaaS и консалтинга",
    example: "Сейчас отчёты собираются вручную по пятницам (B). Представьте дашборд в реальном времени одним кликом (A). Подключите интеграцию за 15 минут (B).",
  },
  {
    code: "4P",
    name: "4P",
    fullName: "Picture – Promise – Prove – Push",
    steps: [
      { key: "Picture", title: "Картина", description: "Нарисовать яркий сценарий использования." },
      { key: "Promise", title: "Обещание", description: "Конкретный измеримый результат." },
      { key: "Prove", title: "Доказательство", description: "Кейс, цифры, гарантия или отзыв." },
      { key: "Push", title: "Призыв", description: "Стимул принять решение сейчас." },
    ],
    bestFor: "B2B-презентации, продающие посты, вебинары",
    example: "Представьте отдел продаж без рутины в CRM (P1). +25% к конверсии за 60 дней (P2). 40 компаний уже подтвердили рост (P3). Запустите пилот на 14 дней бесплатно (P4).",
  },
  {
    code: "4U",
    name: "4U",
    fullName: "Useful – Urgent – Unique – Ultra-specific",
    steps: [
      { key: "Useful", title: "Польза", description: "Прямая выгода для клиента." },
      { key: "Urgent", title: "Срочность", description: "Ограничение по времени или быстрый срок." },
      { key: "Unique", title: "Уникальность", description: "Отличие от конкурентов." },
      { key: "Ultra-specific", title: "Ультра-конкретика", description: "Точные цифры и факты." },
    ],
    bestFor: "Заголовки, УТП, первые 10 секунд питча",
    example: "Увеличьте повторные продажи на 18% за 30 дней с помощью автоматических триггеров в Telegram без разработчиков.",
  },
  {
    code: "FAB",
    name: "FAB",
    fullName: "Features – Advantages – Benefits",
    steps: [
      { key: "Features", title: "Свойство", description: "Характеристика продукта." },
      { key: "Advantages", title: "Преимущество", description: "Что это даёт в сравнении с аналогами." },
      { key: "Benefits", title: "Выгода", description: "Личная или бизнес-выгода клиента." },
    ],
    bestFor: "Презентация сложных продуктов и технических характеристик",
    example: "Встроенный шифрованный бэкап каждые 15 минут (F) защищает от потери данных быстрее ручных выгрузок (A), поэтому вы не потеряете ни одного заказа при сбое (B).",
  },
  {
    code: "ACCA",
    name: "ACCA",
    fullName: "Awareness – Comprehension – Conviction – Action",
    steps: [
      { key: "Awareness", title: "Осведомлённость", description: "Показать существование проблемы/возможности." },
      { key: "Comprehension", title: "Понимание", description: "Объяснить, как работает решение." },
      { key: "Conviction", title: "Убеждённость", description: "Снять сомнения фактами и логикой." },
      { key: "Action", title: "Действие", description: "Чёткий шаг к сделке." },
    ],
    bestFor: "Сложные B2B-сделки, работа со скептиками",
    example: "Осознание утечки бюджета -> Понимание механики сквозной аналитики -> Кейс снижения CPL на 32% -> Назначение аудита.",
  },
  {
    code: "PASTOR",
    name: "PASTOR",
    fullName: "Problem – Amplify – Story – Transformation – Offer – Response",
    steps: [
      { key: "Problem", title: "Проблема", description: "Обозначить проблему." },
      { key: "Amplify", title: "Усиление", description: "Последствия игнорирования." },
      { key: "Story", title: "История", description: "Реальный кейс похожего клиента." },
      { key: "Transformation", title: "Трансформация", description: "Как изменился результат." },
      { key: "Offer", title: "Оффер", description: "Конкретное предложение." },
      { key: "Response", title: "Отклик", description: "Призыв к ответу/заявке." },
    ],
    bestFor: "Длинные продающие письма, экспертные услуги, высокий чек",
    example: "Проблема высокой текучки -> Потеря 400 тыс. ₽ на онбординге -> История клиента -> Переход к удержанию 92% -> Пакет внедрения -> Заявка на разбор.",
  },
  {
    code: "QUEST",
    name: "QUEST",
    fullName: "Qualify – Understand – Educate – Stimulate – Transition",
    steps: [
      { key: "Qualify", title: "Квалификация", description: "Понять, подходит ли клиент." },
      { key: "Understand", title: "Понимание", description: "Показать эмпатию к ситуации." },
      { key: "Educate", title: "Обучение", description: "Дать ценный инсайт." },
      { key: "Stimulate", title: "Стимуляция", description: "Показать выгоду изменений." },
      { key: "Transition", title: "Переход", description: "Перевести к сделке." },
    ],
    bestFor: "Консультативные продажи и discovery-звонки",
    example: "Уточнение масштаба команды -> Признание перегрузки -> Инсайт по автоматизации -> Расчёт экономии -> Согласование теста.",
  },
  {
    code: "SLAP",
    name: "SLAP",
    fullName: "Stop – Look – Act – Purchase",
    steps: [
      { key: "Stop", title: "Стоп", description: "Остановить скролл или поток дел." },
      { key: "Look", title: "Взгляд", description: "Удержать внимание на сути оффера." },
      { key: "Act", title: "Действие", description: "Вовлечь в микро-действие." },
      { key: "Purchase", title: "Покупка", description: "Оформление заказа/оплаты." },
    ],
    bestFor: "Короткие рекламные креативы, мессенджеры, e-commerce",
    example: "Стоп-фраза -> Визуал/цифра выгоды -> Кнопка расчёта -> Оплата со скидкой.",
  },
  {
    code: "STAR",
    name: "STAR",
    fullName: "Situation – Task – Action – Result",
    steps: [
      { key: "Situation", title: "Ситуация", description: "Контекст кейса клиента." },
      { key: "Task", title: "Задача", description: "Какую цель нужно было достичь." },
      { key: "Action", title: "Действие", description: "Что именно было сделано." },
      { key: "Result", title: "Результат", description: "Измеримый итог в цифрах." },
    ],
    bestFor: "Аргументация через кейсы в продажах и поведенческие ответы",
    example: "Клиент терял 30% лидов (S) -> Нужно было ускорить ответ (T) -> Внедрили автоквалификацию (A) -> Рост продаж на 24% за месяц (R).",
  },
  {
    code: "HSO",
    name: "HSO",
    fullName: "Hook – Story – Offer",
    steps: [
      { key: "Hook", title: "Крючок", description: "Провокационный или цепляющий заход." },
      { key: "Story", title: "История", description: "Короткий живой сюжет с инсайтом." },
      { key: "Offer", title: "Оффер", description: "Чёткое предложение с понятной ценностью." },
    ],
    bestFor: "Прогревы, контент-маркетинг, видео-питч",
    example: "Мы слили 200 000 ₽ на рекламу, пока не поменяли 1 экран (H) -> Рассказ о тесте (S) -> Аудит вашего лендинга за 24 часа (O).",
  },
];

export const SALES_FORMATS = [
  { id: "simulation", label: "Симуляция общения с клиентом" },
  { id: "objections", label: "Отработка возражений" },
  { id: "copywriting", label: "Составление продающих текстов" },
  { id: "presentation", label: "Презентация товаров и услуг" },
] as const;

export const CLIENT_PERSONAS = [
  { id: "skeptical", label: "Скептичный (требует цифр и фактов)" },
  { id: "aggressive", label: "Агрессивный (давит по цене и срокам)" },
  { id: "hesitant", label: "Сомневающийся (боится ошибиться)" },
  { id: "interested", label: "Заинтересованный (ищет детали и условия)" },
] as const;

export const SALES_INDUSTRIES = [
  "B2B SaaS и IT-сервисы",
  "E-commerce и ритейл",
  "EdTech и онлайн-образование",
  "Автобизнес и автосервис",
  "Недвижимость",
  "Финансы и консалтинг",
  "Медицина и бьюти-услуги",
] as const;

export const INTERVIEW_DOMAINS = [
  {
    id: "development",
    label: "Разработка ПО",
    specializations: [
      "Frontend (React / Next.js / TypeScript)",
      "Backend (Node.js / Python / Go)",
      "Fullstack разработчик",
      "QA / Тестирование",
      "DevOps / Cloud",
    ],
  },
  {
    id: "product_design",
    label: "Продукт и дизайн",
    specializations: [
      "Product Manager",
      "Project Manager",
      "UX/UI Designer",
      "Системный аналитик",
    ],
  },
  {
    id: "marketing_sales",
    label: "Маркетинг и продажи",
    specializations: [
      "Performance-маркетолог",
      "B2B Sales Manager",
      "Head of Sales / РОП",
      "Контент-маркетолог",
    ],
  },
  {
    id: "data",
    label: "Аналитика и данные",
    specializations: [
      "Data Analyst (SQL / BI / Python)",
      "Data Scientist / ML Engineer",
      "Product Analyst",
    ],
  },
  {
    id: "management_hr",
    label: "Менеджмент и HR",
    specializations: [
      "Team Lead / Engineering Manager",
      "HRBP / IT Recruiter",
      "Операционный директор",
    ],
  },
] as const;

export const INTERVIEW_FORMATS = [
  { id: "open", label: "Свободный ответ" },
  { id: "quiz", label: "Тестирование с вариантами ответов" },
  { id: "simulation", label: "Симуляция реального собеседования" },
  { id: "case", label: "Решение практических кейсов" },
  { id: "bugfix", label: "Поиск и исправление ошибок" },
] as const;

export const DIFFICULTY_LEVELS = [
  { id: "junior", label: "Начальный (Junior)" },
  { id: "middle", label: "Средний (Middle)" },
  { id: "senior", label: "Продвинутый (Senior)" },
  { id: "adaptive", label: "Адаптивный (по истории)" },
] as const;
