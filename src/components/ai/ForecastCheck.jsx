// «Проверка: прогноз и факт»: неделя, которую модель не видела при обучении (test_week.json),
// — линия прогноза AI и линия того, что было на самом деле, в людях. Человек сам видит, что AI угадывает.
//   ai — loadAiData(); gym — зал (у нового зала без истории — неделя похожего зала-примера)
import ForecastChart from "./ForecastChart.jsx";
import { shareWithin10 } from "../../lib/forecast.js";
import { shortDate } from "../../lib/format.js";

export default function ForecastCheck({ ai, gym }) {
  const id = ai.testWeek[gym.id] ? gym.id : gym.forecast_from?.id;
  const t = id && ai.testWeek[id];
  if (!t) return null;
  const s = shareWithin10(t.pred, t.actual);
  const people = (a) => a.map((v) => (v == null ? null : Math.round(v * gym.capacity)));
  const first = t.timestamps[0], last = t.timestamps[t.timestamps.length - 1];
  return (
    <section className="card" id="aiCheck">
      <div className="section-head">
        <h2>Проверка: AI угадал {s.hit} из {s.total} часов</h2>
        <span className="source-pill synthetic">синтетические данные</span>
      </div>
      <p className="muted small">
        Неделя {shortDate(first)}–{shortDate(last)}: модель эти дни не видела, когда училась. «Угадал» — ошибка меньше 10% вместимости
        ({String(gym.capacity / 10).replace(".", ",")} чел.).{id !== gym.id && ` Своей истории у зала ещё нет — показана неделя похожего зала «${gym.forecast_from.name}».`}
      </p>
      <ForecastChart id="checkChart" timestamps={t.timestamps} pred={people(t.pred)} actual={people(t.actual)}
        dayHour="07" y={{ min: 0, title: { display: true, text: "людей в зале" } }} />
      <p className="muted small" style={{ marginTop: 8 }}>
        Как читать: по горизонтали — дни недели (в каждом дне часы работы), по вертикали — сколько людей в зале.
        Чем ближе две линии, тем точнее прогноз.
      </p>
    </section>
  );
}
