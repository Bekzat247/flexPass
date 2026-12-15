// Загрузка JSON из public/data/ (их делает Python) и «сегодня» по времени Бишкека.
// Серверный режим: залы и прогноз модели — из базы через API (/api/site), остальное — как в демо.
import * as store from "./store.js";
import { bishkekNow } from "./clock.js";

export { bishkekNow };

export async function loadJSON(name) {
  // BASE_URL — «/flexpass-bishkek/» из vite.config.js: так путь верный и в npm run dev, и на GitHub Pages
  const res = await fetch(`${import.meta.env.BASE_URL}data/${name}`, { cache: "no-cache" });
  if (!res.ok) throw new Error(`Не удалось загрузить data/${name} (${res.status})`);
  return res.json();
}

// Какой день из forecast.json считать «сегодня». Если сегодняшней даты в файле нет —
// берём первый день и честно пишем «демо-день» (docs/SPEC.md §6).
export function pickDays(forecast, todayDate) {
  let i = forecast.days.indexOf(todayDate);
  const isDemoDay = i < 0;
  if (isDemoDay) i = 0;
  return { today: forecast.days[i], tomorrow: forecast.days[i + 1] || null, isDemoDay };
}

// Новый зал без своей истории: прогноз похожего примера (forecast_from — его id на сервере) → { id, name }
function withForecastSource(gyms) {
  return gyms.map((g) => {
    if (!g.forecast_from || typeof g.forecast_from === "object") return g;
    const from = gyms.find((x) => x.id === g.forecast_from);
    return { ...g, forecast_from: { id: g.forecast_from, name: from ? from.name : g.forecast_from } };
  });
}

// Всё, что нужно страницам «Клиент» и «Зал».
export async function loadSiteData() {
  if (store.IS_SERVER) {
    await store.start();
    const { gyms, forecast } = store.serverSite();
    return { gyms: withForecastSource(gyms), forecast, ...pickDays(forecast, bishkekNow().date) };
  }
  const [gymsFile, forecast] = await Promise.all([loadJSON("gyms.json"), loadJSON("forecast.json")]);
  await store.start(); // демо: проверка неявок по таймеру
  return { gyms: gymsFile.gyms, forecast, ...pickDays(forecast, bishkekNow().date) };
}
