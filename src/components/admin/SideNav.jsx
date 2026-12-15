// Слева: зал и меню разделов. На ноутбуке — узкое меню слева, на телефоне — вкладки сверху.
//   own — кабинет владельца (только его зал); иначе — выбор зала-примера. onSelect(id) — выбрали другой зал.
import { useState } from "react";

const SECTIONS = [
  ["secOverview", "Обзор"], ["secWeek", "Неделя"], ["secBookings", "Брони"],
  ["secPrices", "Цены и места"], ["secMoney", "Деньги"], ["secPayouts", "Выплаты"],
];

export default function SideNav({ gyms, gymId, own, onSelect }) {
  const [active, setActive] = useState("secOverview");

  // Прокрутка к разделу (не через #, потому что # в адресе — это маршрут страницы)
  function go(id) {
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const options = gyms.map((g) => <option key={g.id} value={g.id}>{`${g.name} · ${g.district}`}</option>);
  return (
    <aside className="side">
      {own
        ? <div><div className="muted small">Ваш зал</div><b>{gyms[0].name}</b></div>
        : <label>Зал-пример <select id="gymSelect" value={gymId} onChange={(e) => onSelect(e.target.value)}>{options}</select></label>}
      <nav className="side-nav" aria-label="Разделы">
        {SECTIONS.map(([id, text]) => {
          const payouts = id === "secPayouts";
          return (
            <button key={id} className={`pill${active === id ? " active" : ""}`} data-goto={id} onClick={() => go(id)}
              id={payouts ? "navPayouts" : undefined}>
              {text}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
