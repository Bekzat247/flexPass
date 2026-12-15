// Все параметры платформы в одном месте (docs/SPEC.md §3, §4, §7).

// Режим сайта: сервер (FastAPI + PostgreSQL) включается сам, когда сайт открыт с бэкенда или с ?api=…
// (см. lib/api.js), иначе — демо-режим (localStorage этого браузера).

// Формула цены
export const PRICING = {
  commission: 0.20,  // комиссия сервиса: видит только зал
  lowLoad: 0.30,     // загрузка ниже → минимальная цена зала
  highLoad: 0.85,    // загрузка выше → максимальная цена, «мест мало»
  closeAt: 0.95,     // загрузка выше → продажа закрыта
  roundTo: 10,       // округление цены, сом
};

export const FRESH_MINUTES = 60;  // «сейчас в зале N» действует 60 минут, потом снова прогноз AI

export const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
export const DAY_HOURS = [11, 12, 13, 14, 15, 16, 17];  // «дневные» часы для тарифов и метрик

// Цвет загрузки: зелёный < 40%, жёлтый 40–75%, красный > 75%
export const LOAD_LEVELS = { green: 0.40, red: 0.75 };

// Подсказка «Дешевле в 14:00»: смотрим 6 часов вперёд, показываем, если дешевле хотя бы на 10%
export const HINT = { hoursAhead: 6, minSaving: 0.10 };

// Отмена брони (docs/SPEC.md §2.1 п.5). Кнопка «Отменить» есть до начала часа брони.
export const CANCEL_FREE_MINUTES = 60;  // за 60 минут до начала и раньше — бесплатно, 100% на баланс
export const LATE_CANCEL_REFUND = 0.5;  // позже — 50% на баланс, остальное делится как за визит
export const NO_SHOW_REFUND = 0.5;      // не пришёл и не отменил — 50% на баланс (решение команды 15.12)
export const START_BALANCE = 1500;
export const TOP_UP = 1000;          // «Пополнить» в демо, без оплаты

// Тарифы (§4): платишь pay, на баланс приходит pay × (1 + bonus)
export const TARIFFS = [
  { id: "none", name: "Без тарифа", pay: 0, bonus: 0, classes: ["standard", "advanced", "premium"],
    note: "Пополняете на любую сумму, ходите во все залы по текущей цене." },
  { id: "start", name: "Старт", pay: 2500, bonus: 0.05, classes: ["standard"] },
  { id: "active", name: "Актив", pay: 4000, bonus: 0.10, classes: ["standard", "advanced"] },
  { id: "premium", name: "Премиум", pay: 7000, bonus: 0.15, classes: ["standard", "advanced", "premium"] },
];
export const ROLLOVER_NOTE = "Остаток не сгорает: переходит на следующий месяц (максимум на 1 месяц).";

// Подписи для интерфейса
export const CLASS_NAMES = { standard: "Стандарт", advanced: "Продвинутый", premium: "Премиум" };
export const TYPE_NAMES = {
  gym: "Тренажёрный", pool: "Бассейн", yoga: "Йога", boxing: "Бокс",
  dance: "Танцы", pilates: "Пилатес", gym_pool: "Тренажёрный + бассейн",
};
// Категория каталога по виду зала (как CATEGORIES в backend/app/gym_owner.py): фитнес, йога, пилатес.
// Фильтры «Залов», карты и интересы профиля — по категории.
export const CATEGORY_OF_TYPE = { gym: "fitness", gym_pool: "fitness", pool: "fitness", boxing: "fitness", dance: "fitness",
  yoga: "yoga", pilates: "pilates" };
export const categoryOf = (gym) => gym.category || CATEGORY_OF_TYPE[gym.type] || "fitness";

// Аккаунт (шаг 28): районы Бишкека и фитнес-профиль клиента — те же значения, что в backend/app/auth.py.
// Здоровье, вес, рост не собираем.
export const DISTRICTS = ["Центр", "Золотой квадрат", "Джал", "Асанбай", "Восток-5", "Аламедин-1", "7 мкр", "11 мкр", "Другой"];
export const GOALS = { fit: "Быть в форме", strength: "Сила", endurance: "Выносливость", flexibility: "Гибкость", stress: "Снять стресс" };
export const INTERESTS = { fitness: "Фитнес", yoga: "Йога", pilates: "Пилатес" };
export const TIMES = { morning: "Утро (7–11)", day: "День (11–17)", evening: "Вечер (17–23)" };
export const CATEGORIES = { fitness: "Фитнес", yoga: "Йога", pilates: "Пилатес" };
export const PASSWORD_MIN = 8;
export const MIN_AGE = 16;
