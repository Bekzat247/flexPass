// «На что смотрит модель»: важность признаков LightGBM (доля вклада, gain) — горизонтальные столбцы.
//   importance — feature_importance.json ([{ feature, importance }, …])
import { Chart } from "react-chartjs-2";
import { applyChartTheme } from "../../lib/chartTheme.js";
import { COLORS } from "../../lib/format.js";
import { useTheme } from "../../hooks/useTheme.js";
import { FEATURE_RU } from "./aiFormat.js";

export default function FeatureImportance({ importance }) {
  const theme = useTheme();
  applyChartTheme(); // цвета темы — до того, как график создан

  const data = {
    labels: importance.map((r) => FEATURE_RU[r.feature] || r.feature),
    datasets: [{
      label: "Вклад, %", data: importance.map((r) => +(r.importance * 100).toFixed(1)),
      backgroundColor: COLORS.accent, borderRadius: 6,
    }],
  };
  const options = {
    indexAxis: "y", responsive: true, maintainAspectRatio: false, animation: false,
    plugins: { legend: { display: false } },
    scales: { x: { min: 0, ticks: { callback: (v) => `${v}%` } }, y: { grid: { display: false } } },
  };

  return (
    <section className="card">
      <h3>На что смотрит модель</h3>
      {/* key={theme}: тема сменилась — график создаётся заново с новыми цветами */}
      <div className="chart-box tall"><Chart key={theme} id="impChart" type="bar" data={data} options={options} /></div>
      <p className="muted small" style={{ marginTop: 8 }}>
        Как читать: чем длиннее полоска, тем сильнее этот признак влияет на прогноз. «Вчера», «неделю назад», «среднее за 4 недели» — загрузка зала в тот же час. (Важность признаков LightGBM, gain.)
      </p>
    </section>
  );
}
