// Тарифы (вкладка «Профиль»): платишь pay — на баланс приходит pay × (1 + bonus).
// Пакет покупают оплатой (onBuy → окно «Пополнить» с этим пакетом): тариф и бонус — после «оплачен».
// «Без тарифа» выбирают без оплаты.
import * as store from "../../lib/store.js";
import { TARIFFS, CLASS_NAMES, ROLLOVER_NOTE } from "../../lib/config.js";
import { som } from "../../lib/format.js";

function Tariff({ t, isCur, avg, onBuy }) {
  const credit = Math.round(t.pay * (1 + t.bonus));
  const visits = t.pay ? `Визитов днём: ≈ ${Math.floor(credit / avg)}` : "Платите только за визиты";
  const btnText = t.pay ? (isCur ? "Купить ещё раз" : "Купить пакет") : isCur ? "Ваш тариф" : "Выбрать";
  const act = () => (t.pay ? onBuy(t.id) : store.chooseTariff(t.id));
  return (
    <article className={isCur ? "card tariff current" : "card tariff"}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h3>{t.name}</h3>
        {isCur && <span className="pill active tiny">ваш тариф</span>}
      </div>
      {t.pay ? (
        <>
          <div className="t-price">{som(t.pay)}</div>
          <div>на баланс <b>{som(credit)}</b> <span className="badge green">+{Math.round(t.bonus * 100)}%</span></div>
        </>
      ) : (
        <>
          <div className="t-price">любая сумма</div>
          <div>столько же на баланс</div>
        </>
      )}
      <div className="small">Залы: {t.classes.map((c) => CLASS_NAMES[c]).join(", ")}</div>
      <div className="small">{visits} <span className="muted">(средняя цена 11–17: {som(avg)})</span></div>
      <div className="muted small">{t.note || ROLLOVER_NOTE}</div>
      <button className={isCur ? "btn ghost" : "btn"} data-tariff={t.id} disabled={isCur && !t.pay}
        onClick={() => store.withLogin("client", act)}>{btnText}</button>
    </article>
  );
}

export default function Tariffs({ page, onBuy }) {
  const current = store.role() === "client" ? store.tariff() : null;
  return (
    <section className="section" id="tariffsSection">
      <h2>Тарифы</h2>
      <p className="section-note">Безлимита нет: мы платим залу за каждый визит. Визиты списываются с баланса по текущей цене — днём дешевле, в час пик дороже.</p>
      <div id="tariffs" className="grid">
        {TARIFFS.map((t) => <Tariff key={t.id} t={t} isCur={t.id === current} avg={page.avgDayPrice(t.classes)} onBuy={onBuy} />)}
      </div>
    </section>
  );
}
