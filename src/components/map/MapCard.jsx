// Карточка точки карты — во всплывающем окне и в списке под картой.
//   item      — точка из mapItems(): place (настоящее место), example (пример) или gym (подключённый зал)
//   onOpenGym(id)       — открыть зал во вкладке «Залы» (загрузка, цены, бронь)
//   onConnect(placeId)  — «Это ваш зал? Подключить» → регистрация зала с этим местом (null — кнопку не показываем)
// У настоящего места только факты из каталога: ни загрузки, ни цен мы не знаем и не выдумываем.
import { CATEGORIES } from "../../lib/config.js";
import { googleMapsUrl, osmUrl, linkOf, instagramOf, phonesOf } from "./mapLogic.js";

export const EXAMPLE_NOTE = "Пример — не настоящий зал, цифры смоделированы";

export function MapLinks({ item }) {
  const site = linkOf(item.website);
  const insta = instagramOf(item.instagram);
  return (
    <div className="small map-links">
      {phonesOf(item.phone).map((p) => <a key={p} href={`tel:${p.replace(/[^\d+]/g, "")}`}>{p}</a>)}
      {site && <a href={site.url} target="_blank" rel="noopener noreferrer">{site.label}</a>}
      {insta && <a href={insta.url} target="_blank" rel="noopener noreferrer">{insta.label}</a>}
      <a href={osmUrl(item)} target="_blank" rel="noopener noreferrer">OpenStreetMap</a>
      <a href={googleMapsUrl(item)} target="_blank" rel="noopener noreferrer">Google Карты</a>
    </div>
  );
}

// Подпись источника: OSM или само место (ручное добавление командой)
export function PlaceSource({ item }) {
  if (item.source === "manual" && item.source_url) {
    return <div className="muted tiny-text">Со слов самого места: <a href={item.source_url} target="_blank" rel="noopener noreferrer">{linkOf(item.source_url).label}</a></div>;
  }
  return <div className="muted tiny-text">© OpenStreetMap contributors</div>;
}

export function PlaceBody({ item, onConnect }) {
  return (
    <>
      <div className="muted small">{CATEGORIES[item.category]}{item.address ? ` · ${item.address}` : ""}</div>
      {item.opening_hours && <div className="small">Часы работы (как в OpenStreetMap): <code>{item.opening_hours}</code></div>}
      <MapLinks item={item} />
      <div className="small no-data">Загрузка: нет данных — место ещё не подключено к FlexPass</div>
      {onConnect && (
        <button className="btn ghost small" onClick={() => onConnect(item.id)}>Это ваш зал? Подключить</button>
      )}
      <PlaceSource item={item} />
    </>
  );
}

export function GymBody({ item, onOpenGym }) {
  return (
    <>
      {item.kind === "example"
        ? <span className="badge sample">{EXAMPLE_NOTE}</span>
        : <span className="badge green">подключён к FlexPass</span>}
      <div className="muted small">{CATEGORIES[item.category]} · {item.address || item.district}</div>
      <button className="btn small" onClick={() => onOpenGym(item.id)}>Загрузка, цены и бронь</button>
    </>
  );
}

export default function MapCard({ item, onOpenGym, onConnect }) {
  return (
    <div className="map-card">
      <b>{item.name}</b>
      {item.kind === "place" ? <PlaceBody item={item} onConnect={onConnect} /> : <GymBody item={item} onOpenGym={onOpenGym} />}
    </div>
  );
}
