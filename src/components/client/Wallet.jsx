// Верх вкладок «Залы» и «Профиль», как в мобильном банке: приветствие, карточка баланса и круглые быстрые кнопки.
// Смотреть можно без входа; «Пополнить» и бронь — после входа клиента (store.withLogin откроет окно входа).
import { Link } from "react-router-dom";
import Icon from "../Icon.jsx";
import * as store from "../../lib/store.js";
import { TOP_UP } from "../../lib/config.js";
import { som, plural } from "../../lib/format.js";
import { currentTariff } from "./logic.js";

const NOTE = "Цена визита зависит от загрузки зала: пустой зал — дешевле, час пик — дороже. Цена фиксируется в момент брони.";
const TEST_NOTE = " Тестовый режим: «Пополнить» добавляет 1 000 сом без оплаты.";

// «≈ N визитов днём»: баланс делим на среднюю цену 11–17 в залах тарифа
function visitsLeftText(page, tariff) {
  const n = Math.floor(store.balance() / page.avgDayPrice(tariff.classes));
  return Number.isFinite(n) ? `≈ ${n} ${plural(n, ["визит", "визита", "визитов"])} днём` : "";
}

export default function Wallet({ page }) {
  const u = store.user();
  const client = u?.role === "client";
  const tariff = currentTariff();
  const topUp = () => store.withLogin("client", () => store.topUp(TOP_UP));
  return (
    <>
      <h1 className="hello-title">{client ? `Привет, ${u.first_name}!` : "Привет!"}</h1>
      <section className="home-top">
        <div className="card wallet">
          <div className="muted small" id="balanceLabel">Ваш баланс</div>
          {client ? (
            <>
              <div className="balance" id="balance">{som(store.balance())}</div>
              <div className="wallet-meta">
                <span className="pill lime" id="tariffName">{`Тариф: ${tariff.name}`}</span>
                <span className="small" id="visitsLeft">{visitsLeftText(page, tariff)}</span>
              </div>
            </>
          ) : u?.role === "gym" ? (
            <p className="small" style={{ marginTop: 8 }}>Вы вошли как владелец зала. Бронируют клиенты — ваш кабинет: <Link to="/gym">Зал</Link>.</p>
          ) : (
            <>
              <div className="balance" id="balance">—</div>
              <div className="wallet-meta">
                <button className="btn small" onClick={() => store.askLogin("client", null, "login")}>Войти</button>
                <span className="small">Смотреть залы и цены можно без входа</span>
              </div>
            </>
          )}
        </div>
        <nav className="quick" aria-label="Быстрые действия">
          <button id="topUp" className="quick-btn main" onClick={topUp}><Icon name="plus" />Пополнить</button>
          <Link className="quick-btn" to="/profile"><Icon name="layers" />Тарифы</Link>
          <Link className="quick-btn" to="/stats"><Icon name="chart" />Статистика</Link>
          <Link className="quick-btn" to="/map"><Icon name="map" />Карта</Link>
        </nav>
      </section>
      <p className="section-note" style={{ marginTop: 8 }} id="helloNote">{NOTE + TEST_NOTE}</p>
    </>
  );
}
