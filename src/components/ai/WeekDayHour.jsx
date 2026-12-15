// «Неделя → день → час» и «Месяц»: когда в зале свободно. Один компонент для кабинета зала и окна зала у клиента.
//   site, estimate — данные сайта и month_estimate.json; gym, closed — зал и закрытые им часы; clock — время Бишкека;
//   priceOf(day, hour, L) — цена часа при загрузке L (только у клиента); canPick(day), onPick(day, hour) — выбрать час для брони.
// Первые 7 дней — прогноз AI, дальше — оценка «типичная неделя» (на экране — «оценка, менее точно»).
import { useState } from "react";
import { Chart } from "react-chartjs-2";
import { applyChartTheme } from "../../lib/chartTheme.js";
import { useTheme } from "../../hooks/useTheme.js";
import { COLORS, loadLevel, LEVEL_WORD, pct, hh, shortDate, som } from "../../lib/format.js";
import { HOURS } from "../../lib/config.js";
import {
  daysAhead, calmestDays, openHours, bestTime, weekdayIndex, WEEKDAY_FULL, WEEKDAY_SHORT, hundredOf,
} from "../../lib/forecast.js";

const PLURAL_DATIVE = ["понедельникам", "вторникам", "средам", "четвергам", "пятницам", "субботам", "воскресеньям"];
const dayLabel = (day) => `${WEEKDAY_SHORT[weekdayIndex(day)]} ${shortDate(day)}`;

function Legend({ estimate }) {
  return (
    <div className="legend">
      <span><i className="sw-green" />{LEVEL_WORD.green}</span>
      <span><i className="sw-yellow" />{LEVEL_WORD.yellow}</span>
      <span><i className="sw-red" />{LEVEL_WORD.red}</span>
      {estimate && <span>бледнее — оценка, менее точно</span>}
    </div>
  );
}

// 7 столбиков: средняя загрузка дня. Клик по столбику — часы этого дня.
function WeekBars({ days, today, selected, onSelect }) {
  const theme = useTheme();
  applyChartTheme();
  const color = (x) => COLORS[loadLevel(x.L)] + (x.kind === "estimate" ? "66" : "");
  const data = {
    labels: days.map((x) => [x.day === today ? "сег." : WEEKDAY_SHORT[weekdayIndex(x.day)], shortDate(x.day)]),
    datasets: [{
      label: "Загрузка, %", data: days.map((x) => Math.round(x.L * 100)), backgroundColor: days.map(color), borderRadius: 6,
      borderColor: days.map((x) => (x.day === selected ? COLORS.text : x.day === today ? COLORS.accent : "rgba(0,0,0,0)")),
      borderWidth: 2,
    }],
  };
  const options = {
    responsive: true, maintainAspectRatio: false, animation: false,
    interaction: { mode: "index", intersect: false }, // нажать можно в любом месте над днём, не только по столбику
    plugins: { legend: { display: false }, tooltip: { callbacks: {
      label: (c) => `${c.raw}% · ${LEVEL_WORD[loadLevel(c.raw / 100)]}${days[c.dataIndex].kind === "estimate" ? " (оценка)" : ""}`,
    } } },
    scales: {
      x: { grid: { display: false }, ticks: { autoSkip: false, maxRotation: 0, font: { size: 11 } } },
      y: { min: 0, max: 100, ticks: { callback: (v) => `${v}%` }, title: { display: true, text: "загрузка, %" } },
    },
    onClick: (_e, els) => { if (els.length) onSelect(days[els[0].index].day); },
  };
  return <div className="chart-box"><Chart key={theme} type="bar" data={data} options={options} /></div>;
}

// Календарь на 30 дней: цвет клетки — средняя загрузка дня
function MonthCalendar({ days, today, selected, onSelect }) {
  const lead = weekdayIndex(days[0].day); // пустые клетки до первого дня (неделя с понедельника)
  return (
    <div className="cal" role="grid" aria-label="Загрузка по дням на месяц">
      {WEEKDAY_SHORT.map((w) => <div key={w} className="cal-head">{w}</div>)}
      {Array.from({ length: lead }, (_, i) => <div key={`e${i}`} />)}
      {days.map((x) => (
        <button key={x.day} className={`cal-day ${loadLevel(x.L)}${x.kind === "estimate" ? " est" : ""}${x.day === selected ? " sel" : ""}${x.day === today ? " today" : ""}`}
          onClick={() => onSelect(x.day)} title={`${dayLabel(x.day)}: ${pct(x.L)} · ${LEVEL_WORD[loadLevel(x.L)]}${x.kind === "estimate" ? " (оценка)" : ""}`}>
          <b>{Number(x.day.slice(8, 10))}</b><span>{x.kind === "estimate" ? "≈" : ""}{pct(x.L)}</span>
        </button>
      ))}
    </div>
  );
}

// Часы одного дня: столбики загрузки, лучшее время обведено; у клиента — цена и кнопки часов
function DayHours({ gym, x, hours, clock, today, priceOf, canPick, onPick }) {
  const theme = useTheme();
  applyChartTheme();
  const isPast = (h) => x.day === today && h <= clock.hour;
  const best = bestTime(x.preds, hours, isPast);
  const inBest = (h) => best && h >= best.from && h < best.to;
  const L = (h) => x.preds[HOURS.indexOf(h)];
  const prices = priceOf ? hours.map((h) => priceOf(x.day, h, L(h))) : null;
  const datasets = [{
    type: "bar", label: "Загрузка, %", data: hours.map((h) => Math.round(L(h) * 100)), yAxisID: "y", order: 1, borderRadius: 6,
    backgroundColor: hours.map((h) => COLORS[loadLevel(L(h))] + (isPast(h) ? "40" : x.kind === "estimate" ? "88" : "")),
    borderColor: hours.map((h) => (inBest(h) ? COLORS.text : "rgba(0,0,0,0)")), borderWidth: 2,
  }];
  if (prices) {
    datasets.unshift({ type: "line", label: "Цена, сом", data: prices, yAxisID: "yPrice", order: 0, borderColor: COLORS.accent,
      borderWidth: 2.5, tension: 0.3, spanGaps: true, pointRadius: 3, pointBackgroundColor: COLORS.accent });
  }
  const scales = {
    x: { grid: { display: false }, title: { display: true, text: "час" }, ticks: { maxRotation: 0, font: { size: 11 } } },
    y: { min: 0, max: 100, ticks: { callback: (v) => `${v}%` }, title: { display: true, text: "загрузка, %" } },
  };
  if (prices) scales.yPrice = { position: "right", beginAtZero: true, grid: { drawOnChartArea: false }, title: { display: true, text: "цена, сом" } };
  const data = { labels: hours.map((h) => String(h)), datasets };
  const options = {
    responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: "index", intersect: false },
    plugins: { legend: { display: false } }, scales,
    onClick: (_e, els) => {
      const h = els.length && hours[els[0].index];
      if (h && onPick && canPick?.(x.day) && !isPast(h)) onPick(x.day, h);
    },
  };
  const title = best
    ? `${x.day === today ? "Сегодня" : dayLabel(x.day)}: свободнее всего с ${hh(best.from)} до ${hh(best.to)}`
    : `${x.day === today ? "Сегодня" : dayLabel(x.day)}: часы работы уже прошли`;
  return (
    <div className="wdh-day">
      <h4>{title}</h4>
      <div className="chart-box"><Chart key={theme} type="bar" data={data} options={options} /></div>
      <p className="muted small">
        Как читать: столбик — сколько людей будет в зале в этот час, в % от вместимости ({gym.capacity} чел.). Обведены лучшие часы.
        {prices ? " Линия — цена визита." : ""}{x.kind === "estimate" ? " Это оценка, а не прогноз AI: точность ниже." : ""}
      </p>
      {best && onPick && canPick?.(x.day) && (
        <button className="btn ghost small" onClick={() => onPick(x.day, best.from)}>
          Выбрать {hh(best.from)}{priceOf && priceOf(x.day, best.from, L(best.from)) != null ? ` · ${som(priceOf(x.day, best.from, L(best.from)))}` : ""}
        </button>
      )}
      {onPick && !canPick?.(x.day) && <p className="muted small">Бронь на этот день откроется накануне.</p>}
    </div>
  );
}

export default function WeekDayHour({ site, estimate, metrics, gym, closed, clock, priceOf, canPick, onPick }) {
  const [view, setView] = useState("week");
  const [selected, setSelected] = useState(null);
  const days = daysAhead(site, estimate, gym, closed, view === "week" ? 7 : 30);
  if (!days.length) return <p className="muted small">Прогноза для этого зала пока нет.</p>;
  const hours = openHours(gym, closed);
  const sel = days.find((x) => x.day === selected);
  const calm = calmestDays(days.slice(0, 7));

  // Заголовок-вывод: неделя — два самых спокойных дня; месяц — два самых спокойных дня недели в среднем
  let title;
  if (view === "week") {
    title = `Самые спокойные дни — ${calm.map((x) => (x.day === site.today ? "сегодня" : WEEKDAY_FULL[weekdayIndex(x.day)])).join(" и ")}`;
  } else {
    const byWd = Array.from({ length: 7 }, (_, w) => days.filter((x) => weekdayIndex(x.day) === w).map((x) => x.L));
    const order = byWd.map((xs, w) => ({ w, L: xs.reduce((a, b) => a + b, 0) / (xs.length || 1) })).filter((_, w) => byWd[w].length)
      .sort((a, b) => a.L - b.L).slice(0, 2).sort((a, b) => a.w - b.w);
    title = `В этом месяце спокойнее всего по ${order.map((o) => PLURAL_DATIVE[o.w]).join(" и ")}`;
  }
  const hasEstimate = days.some((x) => x.kind === "estimate");

  return (
    <div className="wdh">
      <div className="section-head">
        <h3>{title}</h3>
        <div className="tabs compact" role="group" aria-label="Период">
          <button className={view === "week" ? "pill active" : "pill"} onClick={() => setView("week")}>Неделя</button>
          <button className={view === "month" ? "pill active" : "pill"} onClick={() => setView("month")}>Месяц</button>
        </div>
      </div>
      {view === "week"
        ? <WeekBars days={days} today={site.today} selected={selected} onSelect={setSelected} />
        : <MonthCalendar days={days} today={site.today} selected={selected} onSelect={setSelected} />}
      <Legend estimate={hasEstimate} />
      <p className="muted small">
        Как читать: {view === "week" ? "столбик" : "клетка"} — средняя загрузка дня в часы работы ({hh(hours[0])}–{hh(hours[hours.length - 1] + 1)}).
        Нажмите на день — покажем часы.
      </p>
      {view === "month" && estimate && metrics && (
        <p className="small est-note">
          Первые 7 дней — прогноз AI: на проверке в {hundredOf(metrics.share_hours_err_lt_10pp)} из 100 часов ошибка меньше 10%.
          Дальше — <b>оценка, менее точно</b>: «типичная неделя» за последние 4 недели. Её проверили так же: на {estimate.check.horizon_days[0]}–{estimate.check.horizon_days[1]} день
          вперёд — {hundredOf(estimate.check.share_hours_err_lt_10pp)} из 100 часов. Праздники и сезон оценка не учитывает.
        </p>
      )}
      {sel && <DayHours gym={gym} x={sel} hours={hours} clock={clock} today={site.today} priceOf={priceOf} canPick={canPick} onPick={onPick} />}
    </div>
  );
}
