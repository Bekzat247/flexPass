// Плашка вверху каждой страницы: откуда данные, сервер это или демо в браузере, и ошибка связи.
import { useStore } from "../hooks/useStore.js";
import { shortDate } from "../lib/format.js";

const TEXTS = {
  real: "Данные залов реальные",
  synthetic: "Залы-примеры выдуманные, их цифры — синтетические данные",
};

// source — поле source из JSON; text — свой текст (например, на карте)
export default function DemoBanner({ source, isDemoDay = false, today = "", text }) {
  const store = useStore();
  let line = text || TEXTS[source] || TEXTS.synthetic;
  line += store.IS_SERVER ? " · сервер FlexPass: брони и деньги в базе PostgreSQL" : " · демо: всё хранится только в этом браузере";
  if (isDemoDay) line += ` · демо-день ${shortDate(today)} (прогноз сделан не на сегодня)`;
  const err = store.IS_SERVER && store.serverStatus().error;
  return <div className={`demo-banner${err ? " warn" : ""}`}>{err ? `${line} · ${err}` : line}</div>;
}
