// Над списком: «Сначала» (ближе / по названию), категория (фитнес / йога / пилатес) и поиск по названию или адресу.
// counts — сколько точек в каждой категории (пилатеса пока может не быть — тогда «0»).
import { SORTS } from "./mapLogic.js";
import { CATEGORIES } from "../../lib/config.js";

export default function SortPills({ sort, onSort, counts, category, onCategory, query, onQuery }) {
  const pill = (active, text, onClick, key) => (
    <button key={key ?? text} className={active ? "pill active" : "pill"} aria-pressed={active} onClick={onClick}>{text}</button>
  );
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return (
    <div className="filters" id="mapSort">
      <div className="filter-row" role="group" aria-label="Вид">
        <span className="filter-label">Вид</span>
        {pill(!category, `Все · ${total}`, () => onCategory(""), "all")}
        {Object.entries(CATEGORIES).map(([c, text]) =>
          pill(category === c, `${text} · ${counts[c] || 0}`, () => onCategory(category === c ? "" : c), c))}
      </div>
      <div className="filter-row" role="group" aria-label="Сначала">
        <span className="filter-label">Сначала</span>
        {SORTS.map(([value, text]) => pill(sort === value, text, () => onSort(value), value))}
      </div>
      <input type="search" className="map-search" placeholder="Поиск: название или улица" aria-label="Поиск места"
        value={query} onChange={(e) => onQuery(e.target.value)} />
    </div>
  );
}
