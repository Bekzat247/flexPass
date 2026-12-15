// «Подробнее о модели» (свёрнуто): средняя ошибка в людях, откуда данные, на что смотрит модель,
// как прогноз превращается в цену, проверка на реальных данных и ограничения. Технические слова (MAE, п.п.) — только здесь.
//   ai — loadAiData()
import FeatureImportance from "./FeatureImportance.jsx";
import HowItWorks from "./HowItWorks.jsx";
import PublicCheck from "./PublicCheck.jsx";
import Limits from "./Limits.jsx";
import { num, pp, period } from "./aiFormat.js";

export default function AiDetails({ ai }) {
  const { metrics: m, importance, pub, pubTest } = ai;
  return (
    <details className="card fold" id="aiDetails">
      <summary><h2>Подробнее о модели</h2></summary>
      <div className="fold-body">
        <h3>Средняя ошибка</h3>
        <p>
          В среднем AI ошибается на ≈ {num(m.mae_model_people)} человека на зал в час, простой способ «как неделю назад» — на ≈ {num(m.mae_baseline_week_people)}.
        </p>
        <p className="muted small">
          Для специалистов: MAE {pp(m.mae_model_pp)} загрузки против {pp(m.mae_baseline_week_pp)} у «неделю назад»
          и {pp(m.mae_baseline_4w_pp)} у «среднее за 4 недели» (п.п. — процентные пункты вместимости). Модель — {m.model_name}.
        </p>

        <h3>Откуда данные</h3>
        <p className="muted">
          Посещения залов-примеров — синтетические данные: мы сгенерировали их по правилам (часы, день недели, вид зала, погода, шум).
          Погода настоящая — Бишкек, Open-Meteo. Обучение {period(m.train_period)}, проверка {period(m.val_period)}, тест {period(m.test_period)}:
          разбиение по времени, тестовые дни модель не видела. {m.weather_effect_note}
        </p>

        {importance && <FeatureImportance importance={importance} />}
        <HowItWorks />
        {pub && pubTest && <section className="card public-box section"><PublicCheck p={pub} t={pubTest} /></section>}
        <Limits m={m} />
      </div>
    </details>
  );
}
