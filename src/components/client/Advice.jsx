// «AI советует»: 3 лучших часа на ближайшие 24 часа (дешевле и меньше людей) с учётом тарифа, фильтров
// и фитнес-профиля клиента (интересы, удобное время, район). «Забронировать» открывает окно зала на этом дне и часе.
import { TYPE_NAMES } from "../../lib/config.js";
import * as store from "../../lib/store.js";
import { som, hh, loadLevel, loadText } from "../../lib/format.js";

export default function Advice({ page, filters, onOpen }) {
  const user = store.user();
  const profile = user?.role === "client" ? user.profile : null;
  const hasProfile = Boolean(profile && (profile.interests?.length || profile.times?.length || profile.district));
  const list = page.adviceOptions(filters, hasProfile ? profile : null);
  return (
    <section id="advice" className="card advice">
      <div className="section-head"><h2>AI советует</h2><span className="pill lime tiny">прогноз AI</span></div>
      <p className="muted small">
        Лучшие часы на ближайшие 24 часа: дешевле и меньше людей по прогнозу AI. Учитываем ваш тариф и фильтры
        {hasProfile ? " и фитнес-профиль." : "."}
        {user?.role === "client" && !hasProfile && !user.is_demo && " Заполните фитнес-профиль в «Профиле» — советы станут точнее."}
      </p>
      {list.length ? (
        <div className="advice-list">
          {list.map((x) => (
            <div className="advice-item" key={x.gym.id}>
              <div>
                <div className="when">{x.day === page.site.today ? "Сегодня" : "Завтра"} {hh(x.hour)} · {x.gym.name}</div>
                <div className="small muted">{x.gym.district} · {TYPE_NAMES[x.gym.type]}</div>
                {x.why.length > 0 && <div className="small accent-text">Подходит вам: {x.why.join(", ")}</div>}
                <div className="small">
                  <b className="accent">{som(x.price)}</b> · <span className={`lvl-text ${loadLevel(x.L)}`}>{loadText(x.L)}</span>
                </div>
              </div>
              <button className="btn small" data-open={x.gym.id} data-open-day={x.day} data-open-hour={x.hour}
                onClick={() => onOpen(x.gym.id, x.day, x.hour)}>Забронировать</button>
            </div>
          ))}
        </div>
      ) : (
        <p className="muted" style={{ marginTop: 12 }}>Под ваш тариф и фильтры в ближайшие 24 часа свободных часов нет.</p>
      )}
    </section>
  );
}
