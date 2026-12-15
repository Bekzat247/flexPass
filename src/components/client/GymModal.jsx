// Окно зала: день (сегодня/завтра), график загрузки и цены по часам, лучшее время, выбор часа, правило отмены,
// «Забронировать за N сом» и прогноз AI «Неделя → день → час» (как в кабинете зала).
//   target — { gymId, day, hour } (день и час, с которыми окно открыли) или null — окно закрыто;
//   onBooked(бронь) — бронь сделана: страница закрывает окно и показывает билет с QR.
import { useEffect, useRef, useState } from "react";
import Modal from "../Modal.jsx";
import HourChart from "./HourChart.jsx";
import WeekDayHour from "../ai/WeekDayHour.jsx";
import * as store from "../../lib/store.js";
import { visitPrice } from "../../lib/pricing.js";
import { bestTime, openHours } from "../../lib/forecast.js";
import { HOURS, CLASS_NAMES, TYPE_NAMES } from "../../lib/config.js";
import { som, pct, hh, shortDate, loadLevel } from "../../lib/format.js";
import { EXAMPLE_NOTE } from "../map/MapCard.jsx";
import { REASON_TEXT, CANCEL_RULE, currentTariff } from "./logic.js";

// Код брони «FP-XXXX», которого ещё нет среди броней (в серверном режиме код выдаёт бэкенд)
function newCode() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // без похожих 0/O и 1/I
  const used = new Set(store.bookings().map((b) => b.code));
  let code;
  do {
    code = "FP-" + Array.from({ length: 4 }, () => abc[Math.floor(Math.random() * abc.length)]).join("");
  } while (used.has(code));
  return code;
}

// Кнопка часа: время, цена (или почему купить нельзя), загрузка
function HourChip({ x, selected, onPick }) {
  const cls = ["chip", x.open ? `lvl-${loadLevel(x.L)}` : "off", selected ? "selected" : ""].join(" ");
  return (
    <button className={cls} data-hour={x.hour} disabled={!x.open} onClick={() => onPick(x.hour)}>
      <b>{hh(x.hour)}</b><span>{x.open ? som(x.price) : REASON_TEXT[x.reason]}</span><span className="lvl">{pct(x.L)}</span>
    </button>
  );
}

// Содержимое окна. Создаётся заново при каждом открытии (Modal рисует его, только пока окно открыто).
function GymModalBody({ page, ai, target, onClose, onBooked }) {
  const { site } = page;
  const [day, setDay] = useState(target.day);
  const [hour, setHour] = useState(target.hour);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false); // идёт бронь: в пилоте ответ 1–3 секунды, не даём нажать дважды
  const bookRef = useRef(null);
  const scrollToBook = useRef(false);

  // После «Выбрать» в «Лучших часах недели» прокручиваем к кнопке брони (уже с новым днём и часом)
  useEffect(() => {
    if (!scrollToBook.current) return;
    scrollToBook.current = false;
    bookRef.current.scrollIntoView({ block: "center", behavior: "smooth" });
  });

  const gym = page.gymById(target.gymId);
  const s = store.gymSettings(gym);
  const slots = HOURS.map((h) => page.slot(gym, day, h));
  const sel = slots.find((x) => x.hour === hour && x.open); // выбранный час, если его ещё можно купить
  const visible = slots.filter((x) => x.reason !== "past");
  // Лучшее время выбранного дня: самые свободные часы подряд (прогноз AI), только ещё не начавшиеся
  const best = bestTime(slots.map((x) => x.L), openHours(gym, s.closed_hours), (h) => day === site.today && h <= page.clock.hour);
  const sub = `${CLASS_NAMES[gym.class]} · ${TYPE_NAMES[gym.type]} · ${s.price_min}–${s.price_max} сом · вместимость ${gym.capacity}`
    + (gym.forecast_from ? ` · прогноз AI — по похожему залу «${gym.forecast_from.name}» (синтетические данные)` : "");

  function pickDay(d) { setDay(d); setHour(null); setError(""); }
  function pickHour(h) { setHour(h); setError(""); }
  function pickBest(d, h) { setDay(d); setHour(h); setError(""); scrollToBook.current = true; }

  // Бронировать может только клиент: без входа откроется окно входа, после входа бронь продолжится
  function book() {
    setError("");
    store.withLogin("client", doBook);
  }

  async function doBook() {
    const x = page.slot(gym, day, hour);
    const tariff = currentTariff();
    // Проверки (docs/SPEC.md §2.1): тариф, час открыт и квота, баланс
    if (!tariff.classes.includes(gym.class)) {
      return setError(`Тариф «${tariff.name}» не включает залы класса «${CLASS_NAMES[gym.class]}». Смените тариф внизу страницы.`);
    }
    if (!x.open) return setError(`Этот час купить нельзя: ${REASON_TEXT[x.reason]}.`);
    // Цена фиксируется в момент брони. Если она изменилась, пока клиент смотрел, — честно говорим
    // (setError перерисует окно, и на кнопке будет новая цена)
    if (x.price !== sel.price) {
      return setError(`Цена изменилась, пока вы выбирали: теперь ${som(x.price)}. Нажмите «Забронировать» ещё раз.`);
    }
    if (store.balance() < x.price) return setError(`Не хватает ${som(x.price - store.balance())}. Нажмите «Пополнить».`);

    const booking = { code: store.IS_SERVER ? null : newCode(), gym_id: gym.id, date: day, hour, price: x.price };
    setBusy(true);
    let saved;
    try {
      saved = await store.book(booking);
    } catch (err) {
      setBusy(false);
      return setError(err.message);
    }
    onBooked(saved || booking);
  }

  return (
    <>
      <div className="modal-head">
        <div>
          <h3 id="mTitle">{gym.name} · {gym.district}</h3>
          {gym.is_demo && <span className="badge sample">{EXAMPLE_NOTE}</span>}
          <div id="mSub" className="muted small">{sub}</div>
        </div>
        <button className="close" data-close="gymModal" aria-label="Закрыть" onClick={onClose}>×</button>
      </div>
      <div className="tabs" id="mDays">
        {[site.today, site.tomorrow].filter(Boolean).map((d) => (
          <button key={d} className={d === day ? "pill active" : "pill"} data-day={d} onClick={() => pickDay(d)}>
            {d === site.today ? "Сегодня" : "Завтра"} {shortDate(d)}
          </button>
        ))}
      </div>
      {/* Клик по столбику выбирает час (ошибку при этом не стираем — как в старой версии) */}
      <div className="chart-box"><HourChart page={page} slots={slots} onPick={setHour} /></div>
      <div className="legend">
        <span><i className="sw-green" />загрузка (прогноз AI)</span>
        <span><i className="sw-accent" />цена, сом</span>
        <span>прошедшие часы приглушены, текущий обведён</span>
      </div>
      {best && (
        <p className="best-time" id="mBestTime">
          Лучшее время {day === site.today ? "сегодня" : "завтра"}: <b>{hh(best.from)}–{hh(best.to)}</b>
          {" "}<button className="link-btn" onClick={() => pickBest(day, best.from)}>выбрать {hh(best.from)}</button>
        </p>
      )}
      <h4 style={{ margin: "16px 0 8px" }}>Выберите час</h4>
      <div className="hours" id="mHours">
        {visible.length
          ? visible.map((x) => <HourChip key={x.hour} x={x} selected={sel && x.hour === sel.hour} onPick={pickHour} />)
          : <p className="muted">На сегодня часов не осталось — откройте «Завтра».</p>}
      </div>
      {/* Правило отмены — до кнопки, чтобы клиент видел его заранее (docs/SPEC.md §2.1). В пилоте — без денег. */}
      <p className="muted small" id="mRule" style={{ marginTop: 16 }}>
        {`Цена фиксируется в момент брони. ${CANCEL_RULE}`}
      </p>
      <div id="mError" className="error">{error}</div>
      <button id="mBook" ref={bookRef} className="btn big" disabled={!sel || busy} onClick={book}>
        {sel ? `Забронировать за ${som(sel.price)}` : "Выберите час"}
      </button>
      <div className="modal-section" id="mWeek">
        <WeekDayHour site={site} estimate={ai?.estimate} metrics={ai?.metrics} gym={gym} closed={s.closed_hours} clock={page.clock}
          priceOf={(_d, _h, L) => visitPrice(gym, L, s)} canPick={page.canBook} onPick={pickBest} />
      </div>
    </>
  );
}

export default function GymModal({ page, ai, target, onClose, onBooked }) {
  return (
    <Modal open={Boolean(target)} onClose={onClose} id="gymModal">
      <GymModalBody page={page} ai={ai} target={target} onClose={onClose} onBooked={onBooked} />
    </Modal>
  );
}
