// «Насколько точен AI» простыми словами. Все числа — из файлов метрик (их считает Python), руками не вписываем.
//   ai — loadAiData(): metrics (синтетика), pub (реальные открытые данные, США) — pub может быть null
//   gym — зал: на его вместимости объясняем пример «Зал на 40 человек…»
import { period } from "./aiFormat.js";
import { tenOf, hundredOf } from "../../lib/forecast.js";

// Пример для зала вместимостью cap: AI говорит «половина зала», 10% вместимости — допустимая ошибка
function example(cap) {
  const pred = Math.round(cap / 2);
  const tol = cap * 0.1;
  return { cap, pred, lo: Math.floor(pred - tol) + 1, hi: Math.ceil(pred + tol) - 1 };
}

export default function Accuracy({ ai, gym }) {
  const { metrics: m, pub } = ai;
  const ex = example(gym.capacity);
  return (
    <>
      <section className="card accuracy" id="aiAccuracy">
        <div className="section-head">
          <h2>Насколько точен AI</h2>
          <span className="source-pill synthetic">синтетические данные</span>
        </div>
        <p className="big-claim">
          В <b>{tenOf(m.share_hours_err_lt_10pp)} из 10</b> часов ошибка прогноза меньше 10%
        </p>
        <p className="muted">
          Простой способ «как неделю назад» — {tenOf(m.share_hours_err_lt_10pp_baseline_week)} из 10.
          Точно: {hundredOf(m.share_hours_err_lt_10pp)} из 100 часов у AI и {hundredOf(m.share_hours_err_lt_10pp_baseline_week)} из 100
          у простого способа — проверка на {m.n_test_hours} часах ({period(m.test_period)}), которые модель не видела при обучении.
        </p>
        <div className="example">
          <b>Пример.</b> Зал на {ex.cap} человек. AI говорит: в 18:00 будет {ex.pred}. Пришли от {ex.lo} до {ex.hi} — значит, AI угадал
          (ошибка меньше 10% вместимости, то есть меньше {String(ex.cap / 10).replace(".", ",")} человек).
        </div>
      </section>

      {pub && (
        <section className="card accuracy" id="aiReal">
          <div className="section-head">
            <h2>Проверка на реальных данных</h2>
            <span className="source-pill real">реальные данные, США</span>
          </div>
          <p>
            Тот же метод на настоящем студенческом спортзале в США (открытые данные OpenML {pub.openml_id}): в <b>{hundredOf(pub.share_hours_err_lt_10pp)} из 100</b> часов
            ошибка меньше 10%
            {pub.extra_check && <>, в обычные недели семестра — в <b>{hundredOf(pub.extra_check.share_hours_err_lt_10pp)} из 100</b></>}.
          </p>
          <p className="muted small">
            Там 10% — это {Math.round(pub.max_people_year / 10)} человек: десятая часть самого загруженного часа за год ({Math.round(pub.max_people_year)} чел.).
            Это не Бишкек: проверяем, что метод работает на поведении настоящих людей. Для Бишкека нужны данные подключённых залов.
          </p>
        </section>
      )}
    </>
  );
}
