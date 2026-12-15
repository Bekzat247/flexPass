// Вместо действия в кабинете-примере («Пришёл», цены, «сейчас в зале»): управлять может только владелец зала.
import * as store from "../../lib/store.js";

export default function ManageCta({ text = "Зарегистрируйте свой зал, чтобы управлять им." }) {
  const gymOwner = store.role() === "gym";
  return (
    <div className="manage-cta">
      <span className="small">{gymOwner ? "Это пример — управлять можно только своим залом." : text}</span>
      {!gymOwner && <button type="button" className="btn small" onClick={() => store.askLogin("gym", null, "gym")}>Зарегистрировать зал</button>}
    </div>
  );
}
