// Список под картой. list — уже отфильтрованные и отсортированные точки, onShow(item) — «На карте».
// Остальное — как у карточки во всплывающем окне (MapCard).
import { CATEGORIES } from "../../lib/config.js";
import { MapLinks, EXAMPLE_NOTE } from "./MapCard.jsx";

export default function MapList({ list, onShow, onOpenGym, onConnect }) {
  return (
    <div id="mapList" className="stack">
      {list.map((x) => (
        <div key={`${x.kind}-${x.id}`} className="card map-row" data-kind={x.kind}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <b>{x.name}</b>
            {x.kind === "example" && <div><span className="badge sample">{EXAMPLE_NOTE}</span></div>}
            {x.kind === "gym" && <div><span className="badge green">подключён к FlexPass</span></div>}
            <div className="muted small">{CATEGORIES[x.category]}{x.address ? ` · ${x.address}` : x.district ? ` · ${x.district}` : ""}</div>
            {x.kind === "place" && (
              <>
                <MapLinks item={x} />
                <div className="muted small">
                  Нет данных о загрузке — не подключено к FlexPass.
                  {onConnect && <> <button className="link-btn" onClick={() => onConnect(x.id)}>Это ваш зал? Подключить</button></>}
                </div>
              </>
            )}
          </div>
          <div className="map-row-actions">
            {x.kind !== "place" && <button className="btn small" onClick={() => onOpenGym(x.id)}>Открыть</button>}
            <button className="btn ghost small" onClick={() => onShow(x)}>На карте</button>
          </div>
        </div>
      ))}
    </div>
  );
}
