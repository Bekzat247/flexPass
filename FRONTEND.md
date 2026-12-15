# FlexPass — фронтенд на React (для разработчика)

Сайт: React 18 + Vite, JavaScript (JSX, без TypeScript), React Router с `HashRouter`. Данные — бэкенд FastAPI + PostgreSQL (серверный режим, [BACKEND.md](BACKEND.md)) или, без него, готовые JSON в `public/data/` и `localStorage` (демо) / Google Таблица (пилот). Как устроено всё целиком (модель, пилот) — в [ARCHITECTURE.md](ARCHITECTURE.md).

## Как запустить

Нужен Node.js 22 (или 20.19+). В корне репозитория:

```powershell
npm install
```

```powershell
npm run dev
```

Откройте адрес из окна (обычно http://localhost:5173/flexpass-bishkek/). Правки в `src/` видны сразу, без перезагрузки.

| Команда | Что делает |
|---|---|
| `npm run dev` | Сайт для разработки. |
| `npm test` | Проверки Vitest: цена и правило отмены (`pricing.test.js`), прогноз (`forecast.test.js`), пополнение (`payments.test.js`), карта (`mapLogic.test.js`) и др. |
| `npm run build` | Готовый сайт в `dist/`. |
| `npm run preview` | Открыть собранный `dist/`, как на GitHub Pages. |

Публикует сайт GitHub Actions (`.github/workflows/deploy.yml`): push в `main` → `npm ci` → `npm test` → `npm run build` → GitHub Pages. Тесты не прошли — сайт не меняется.

С бэкендом у себя: запустите его (`backend\start.cmd` или `python backend/manage.py serve`) и откройте http://localhost:5173/flexpass-bishkek/?api=http://127.0.0.1:8000 (выключить: `?api=off`); или откройте сайт прямо с бэкенда: http://127.0.0.1:8000/flexpass-bishkek/ (нужен `npm run build`).


## Что где лежит

```
index.html            оболочка: <div id="root"> и скрипт темы в <head> (тема ставится до React — без мигания)
vite.config.js        base: '/flexpass-bishkek/' (имя репозитория) и настройки Vitest
public/data/*.json    данные для сайта; их создаёт Python (model/*.py), руками не править
src/
  main.jsx            точка входа: шрифт, стили, <App />
  App.jsx             маршруты (адреса страниц)
  styles/style.css    весь дизайн: две темы, лаймовый акцент, карточки, кольца загрузки
  lib/                логика без интерфейса (перенесена из старой версии почти без изменений)
  hooks/              хуки: данные, хранилище, часы, тема
  components/         общие компоненты + папка на каждую страницу
  pages/              страницы целиком
```

### Маршруты (`src/App.jsx`)

| Адрес | Страница | Файл |
|---|---|---|
| `#/` | Клиент → «Залы» | `pages/ClientPage.jsx` (`view="gyms"`) |
| `#/visits` | Клиент → «Визиты» | `pages/ClientPage.jsx` (`view="visits"`) |
| `#/profile` | Клиент → «Профиль» (тарифы, «Как зайти в зал») | `pages/ClientPage.jsx` (`view="profile"`) |
| `#/map` | Клиент → «Карта» | `pages/MapPage.jsx` |
| `#/gym/g1` | Зал → «Брони и вход» (`g1` — id зала; `#/gym` откроет свой зал или первый пример) | `pages/GymAdminPage.jsx` |
| `#/gym/g1/ai` | Зал → «Прогноз AI» (старый `#/ai` ведёт сюда) | `pages/GymAdminPage.jsx` (`AiTab`) |
| `#/gym/g1/money` | Зал → «Доход и выплаты» | `pages/GymAdminPage.jsx` |
| `#/gym/g1/settings` | Зал → «Настройки» | `pages/GymAdminPage.jsx` |
| `#/pay/<id>` | Страница оплаты пополнения (тестовый провайдер) | `pages/PayPage.jsx` |
| `#/privacy`, `#/terms` | Конфиденциальность, условия | `pages/LegalPage.jsx` |

После входа видны только адреса своей роли: `Only` в `App.jsx` ведёт клиента с `#/gym` в «Залы», владельца с `#/` — в кабинет.

`#` в адресе нужен GitHub Pages: без него обновление страницы `/gym/g1` дало бы 404.

### `src/lib/` — логика

| Файл | Что делает |
|---|---|
| `config.js` | Все числа платформы: формула цены, комиссия, правило отмены, тарифы, стартовый баланс, районы и фитнес-профиль. |
| `pricing.js` | Чистые расчёты: цена по загрузке, доля зала, почему час закрыт, загрузка «сейчас», возврат при отмене (`cancelTerms`), сколько из цены делится (`keptPrice`). Проверяется в `pricing.test.js`. |
| `data.js` | Загрузка JSON (`loadJSON`, `loadSiteData`, `loadAiData` — метрики, прогноз и факт, оценка на месяц; `loadPlaces` — каталог настоящих мест), время в Бишкеке (`bishkekNow`), «демо-день». |
| `forecast.js` | Графики прогноза: дни вперёд (`daysAhead`: 7 дней AI, дальше — оценка), лучшее время (`bestTime`), «угадал» (`shareWithin10`), «9 из 10» (`tenOf`). Проверяется в `forecast.test.js`. |
| `payments.js` | Пополнение: пределы суммы, быстрые суммы, пакеты с бонусом, способы оплаты (`quote`), итог тестовой оплаты (`settle`: только из «ждёт оплаты», повтор не пополняет). Проверяется в `payments.test.js`; сервер проверяет то же сам. |
| `revenue.js` | Деньги зала вперёд: оценка дохода по последним 4 неделям (`revenueOutlook`), пустые часы и сколько на них заработать (`emptyHours`). |
| `store.js` | Хранилище: баланс, тариф, брони, настройки залов, «сейчас в зале». Сервер — бэкенд (`IS_SERVER`), демо — `localStorage`. Функции одни и те же: `book` (возвращает бронь с кодом), `cancel`, `checkIn`, `setPeopleNow`, `saveGymSettings`, пополнение — `createPayment`, `getPayment`, `finishTestPayment`, `payments` (чеки); аккаунт — `user`, `role`, `signIn`, `register`, `withLogin(роль, действие)`… |
| `api.js` | Серверный режим: адрес API (`API_BASE`, `IS_SERVER`) и `api(path, {method, body, token})` — ошибки бэкенда приходят текстом для человека. |
| `format.js` | Форматы: `som`, `pct`, `hh`, `shortDate`, `weekday`, `plural`, уровень загрузки (`loadLevel`, `loadText`), цвета темы для графиков (`COLORS`). |
| `chartTheme.js` | Chart.js: регистрация и цвета текущей темы (`applyChartTheme`). |

### `src/hooks/`

| Хук | Зачем |
|---|---|
| `useStore()` | Компонент перерисуется, когда поменяются брони, баланс, «сейчас в зале» — в этой вкладке, в соседней или на сервере. Возвращает модуль `store`: `store.balance()`, `store.bookings()`… |
| `useLoad(key, fn)` | Загрузить данные один раз на весь сайт: `const { data, error } = useLoad("site", loadSiteData)`. Пока грузится — `data === null`. |
| `useClock()` | Дата, час и минута в Бишкеке, обновляются раз в 30 секунд. |
| `useTheme()` | `"light"` или `"dark"`. Дайте графику `key={theme}` — при смене темы он нарисуется заново в новых цветах. |

### `src/components/` — общие компоненты

| Компонент | Что это |
|---|---|
| `Layout` | Рамка страницы: плашка «демо / сервер», шапка (Клиент · Зал — после входа только свой раздел; тема, «Войти» или имя с меню, «Сбросить демо» — только в демо), окно входа, нижнее меню (`tabs`), заголовок вкладки (`title`). |
| `DemoBanner` | Плашка вверху: откуда данные (синтетика или реальные), сервер или демо, ошибка связи с сервером. |
| `BottomNav` | Меню клиента из 4 вкладок: на телефоне внизу, на ноутбуке сверху. |
| `ThemePicker` | «Как в системе / Светлая / Тёмная». |
| `LoadRing` | Кольцо загрузки с процентом. |
| `Heatmap` | Тепловая карта «дни × часы». |
| `Modal` | Окно на `<dialog>`: `open`, `onClose`. На телефоне — на весь экран, с `className="modal sheet"` — снизу. |
| `Icon` | Иконки: `plus`, `layers`, `ticket`, `map`, `grid`, `user`, `chart`. |
| `FatalError`, `ErrorBoundary` | Понятная ошибка вместо пустого экрана. |

Компоненты одной страницы — в её папке:
- `client/`: `Wallet` (баланс и быстрые кнопки), `Advice` («AI советует»), `Filters`, `GymList`, `GymCard`, `GymModal` (окно зала), `HourChart`, `BestWeek` («лучшие часы недели»), `TicketModal` (QR и код), `CancelModal`, `Visits`, `Tariffs`, `HowToEnter`, `Stats`, `logic.js`;
- `auth/`: `AuthModal` (вход, регистрация, «Забыли пароль?»), `AccountButton`, `AccountCard`, `GymFields`;
- `admin/`: `SideNav`, `ManageCta` («Зарегистрируйте свой зал» вместо действий в примере), `GymProfile` (данные зала владельца), `PeopleNow`, `Kpis`, `TodayChart`, `Bookings` («Пришёл»), `SettingsForm`, `Money`, `Payouts` (CSV), `logic.js`;
- `map/`: `GymMap` (react-leaflet), `GymPopupCard`, `MapList`, `SortPills`, `mapLogic.js`;
- `ai/`: `ModelSummary`, `DataSource`, `TestForecast` + `ForecastChart`, `FeatureImportance`, `MetricsTable`, `PublicCheck`, `Simulation`, `ScaleScenario`, `HowItWorks`, `Limits`, `aiFormat.js`.

В `logic.js` каждой папки — расчёты этой страницы без JSX: их проще читать и проверять.

## Как добавить экран

Пример: страница «Акции» по адресу `#/promo`.

1. Создайте `src/pages/PromoPage.jsx`:

   ```jsx
   import Layout from "../components/Layout.jsx";
   import FatalError from "../components/FatalError.jsx";
   import { useLoad } from "../hooks/useSiteData.js";
   import { loadSiteData } from "../lib/data.js";

   export default function PromoPage() {
     const { data: site, error } = useLoad("site", loadSiteData); // те же данные, что у других страниц
     return (
       <Layout active="client" title="FlexPass — акции" tabs>
         <main className="container">
           <h1>Акции</h1>
           {error && <FatalError error={error} />}
           {site && <p className="muted">Залов: {site.gyms.length}</p>}
         </main>
       </Layout>
     );
   }
   ```

2. В `src/App.jsx` добавьте маршрут: `<Route path="/promo" element={<PromoPage />} />` (и `import PromoPage from "./pages/PromoPage.jsx";`).
3. Ссылка на экран: `<Link to="/promo">Акции</Link>` из `react-router-dom` (не `<a href>` — тогда страница загрузится заново).
4. Нужны брони или баланс — `const store = useStore();`, потом `store.bookings()`. Нужно действие — вызовите функцию `store` (`store.book(...)`), страница перерисуется сама.
5. Стили — в `src/styles/style.css`, через переменные темы (`var(--text)`, `var(--surface)`, `var(--accent)`), чтобы экран работал в обеих темах. Проверьте ширину 375 px (телефон) и 1280 px (ноутбук).

## Правила

- Тексты интерфейса — по-русски; имена в коде — по-английски; комментарии — по-русски и коротко.
- Логику цены и отмены меняйте в `src/lib/`, а не в компонентах, и запускайте `npm test`.
- Всё смоделированное и синтетическое подписываем на экране как смоделированное. Реальные названия залов — только у партнёров с письменным согласием.
- Никаких настоящих платежей, паролей и личных данных.
