// «Доход от FlexPass: что дальше» и «Пустые часы следующей недели» — для владельца зала (и в примере кабинета).
// Доход: факт прошлых недель (выплаты) + оценка на следующую неделю, месяц и год с диапазоном «от–до».
// Пустые часы: прогноз AI на 7 дней и сколько на них можно заработать по минимальной цене (оценка).
// Сервер: недели — из выплат зала (/payouts/history). Демо: снимок public/data/revenue_weeks.json (manage.py export-static).
import { useEffect, useState } from "react";
import { Chart } from "react-chartjs-2";
import * as store from "../../lib/store.js";
import { loadJSON } from "../../lib/data.js";
import { applyChartTheme } from "../../lib/chartTheme.js";
import { useTheme } from "../../hooks/useTheme.js";
import { COLORS, som, shortDate, hh, plural } from "../../lib/format.js";
import { revenueOutlook, emptyHours } from "../../lib/revenue.js";
import { weekdayIndex, WEEKDAY_SHORT } from "../../lib/forecast.js";
import { PRICING } from "../../lib/config.js";

const range = (r) => `от ${som(r.min)} до ${som(r.max)}`;

// Закрытые недели зала, от старой к новой: [{ from, to, visits, share, is_synthetic }]
async function loadWeeks(gymId) {
  if (store.IS_SERVER) {
    const weeks = await store.payoutHistory(gymId);
    return weeks.filter((w) => w.status === "paid").reverse();
  }
  const file = await loadJSON("revenue_weeks.json");
  return file.gyms[gymId] || [];
}

function WeeksChart({ outlook }) {
  const theme = useTheme();
  applyChartTheme();
  const { weeks, week } = outlook;
  const data = {
    labels: [...weeks.map((w) => shortDate(w.from)), "следующая"],
    datasets: [
      { label: "Получили, сом", data: [...weeks.map((w) => w.share), null], backgroundColor: COLORS.accent, borderRadius: 6, stack: "a" },
      { label: "Оценка, сом", data: [...weeks.map(() => null), Math.round(week.avg)], backgroundColor: COLORS.accent + "55",
        borderColor: COLORS.accent, borderWidth: 2, borderDash: [4, 3], borderRadius: 6, stack: "a" },
    ],
  };
  const options = {
    responsive: true, maintainAspectRatio: false, animation: false,
    plugins: { legend: { display: false }, tooltip: { callbacks: {
      label: (c) => (c.datasetIndex === 1 ? `оценка ≈ ${som(c.raw)} (${range(week)})` : `получили ${som(c.raw)}`),
    } } },
    scales: {
      x: { grid: { display: false }, title: { display: true, text: "неделя, с понедельника" } },
      y: { beginAtZero: true, title: { display: true, text: "сом" } },
    },
  };
  return <div className="chart-box"><Chart key={theme} type="bar" data={data} options={options} /></div>;
}

function Outlook({ gym }) {
  const [weeks, setWeeks] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    loadWeeks(gym.id).then((w) => alive && setWeeks(w), (err) => alive && setError(err.message));
    return () => { alive = false; };
  }, [gym.id]);
  if (error) return <section className="card"><p className="warn small">{error}</p></section>;
  if (!weeks) return <section className="card"><p className="muted small">Загружаем прошлые недели…</p></section>;
  const o = revenueOutlook(weeks);
  if (!o) {
    return (
      <section className="card" id="revenueOutlook">
        <h2>Доход от FlexPass: что дальше</h2>
        <p className="muted">Оценка появится, когда закроются первые 2 недели с визитами.</p>
      </section>
    );
  }
  const synthetic = weeks.some((w) => w.is_synthetic) || !store.IS_SERVER;
  return (
    <section className="card" id="revenueOutlook">
      <div className="section-head">
        <h2>Следующая неделя: ≈ {som(o.week.avg)}</h2>
        {synthetic && <span className="source-pill synthetic">синтетические данные</span>}
      </div>
      <p className="muted small">
        Сколько зал получает от клиентов FlexPass (уже без комиссии). Оценка по последним {o.weeks.length} неделям.
        {!store.IS_SERVER && " Прошлые недели — снимок синтетической истории с сервера; брони, сделанные в демо, — ниже в «Деньгах» и «Выплатах»."}
      </p>
      <WeeksChart outlook={o} />
      <p className="muted small">Как читать: сплошные столбики — сколько вы получили за прошлые недели, бледный — оценка на следующую.</p>
      <div className="money-line"><span className="muted">Следующая неделя (оценка)</span><b>{range(o.week)}</b></div>
      <div className="money-line"><span className="muted">Следующие 30 дней (оценка)</span><b>{range(o.month)}</b></div>
      <div className="money-line"><span className="muted">Год — сценарий, если всё останется как сейчас</span><b>{range(o.year)}</b></div>
      <p className="muted small" style={{ marginTop: 8 }}>
        Оценка: среднее последних недель, «от» — как в самую слабую из них, «до» — как в самую сильную.
        Год — не прогноз: сезон, новые клиенты и ваши цены его изменят.
      </p>
    </section>
  );
}

function EmptyHours({ site, gym, settings, clock }) {
  const e = emptyHours(site, gym, settings, clock);
  const busyDays = e.days.filter((d) => d.count);
  return (
    <section className="card" id="emptyHours">
      <div className="section-head">
        <h2>Пустые часы ближайших {e.days.length} {plural(e.days.length, ["дня", "дней", "дней"])}: {e.count}</h2>
        <span className="pill lime tiny">прогноз AI</span>
      </div>
      <p className="muted small">
        Часы, когда в зале по прогнозу меньше {Math.round(PRICING.lowLoad * 100)}% людей — FlexPass продаёт их по вашей минимальной цене ({som(settings.price_min)}).
      </p>
      {busyDays.length ? (
        <ul className="empty-days">
          {busyDays.map((d) => (
            <li key={d.day}>
              <b>{d.day === site.today ? "Сегодня" : `${WEEKDAY_SHORT[weekdayIndex(d.day)]} ${shortDate(d.day)}`}</b>
              <span>{d.ranges.map((r) => `${hh(r.from)}–${hh(r.to)}`).join(", ")}</span>
            </li>
          ))}
        </ul>
      ) : <p className="muted">По прогнозу пустых часов нет.</p>}
      {e.count > 0 && (
        <>
          <div className="money-line"><span className="muted">Если в каждый пустой час придёт 1 клиент</span><b>{som(e.low)}</b></div>
          <div className="money-line">
            <span className="muted">Если придут все {settings.max_our_per_hour} мест, которые вы отдаёте в час</span><b>{som(e.high)}</b>
          </div>
          <p className="muted small" style={{ marginTop: 8 }}>Оценка: вам за визит — {som(e.perVisit)} (минимальная цена без комиссии). Больше мест — в «Настройках».</p>
        </>
      )}
    </section>
  );
}

export default function RevenueForecast({ site, gym, settings, clock }) {
  return (
    <div className="grid two">
      <Outlook gym={gym} />
      <EmptyHours site={site} gym={gym} settings={settings} clock={clock} />
    </div>
  );
}
