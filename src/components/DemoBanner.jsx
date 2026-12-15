// Плашка вверху каждой страницы: откуда данные, сервер это или демо в браузере, и ошибка связи.
import { useStore } from "../hooks/useStore.js";
import { shortDate } from "../lib/format.js";
import { t } from "../i18n/index.js";


// source — поле source из JSON; text — свой текст (например, на карте)
export default function DemoBanner({ source, isDemoDay = false, today = "", text }) {
  const store = useStore();
  let line = text || t(source === "real" ? "banner.real" : "banner.synthetic");
  line += t(store.IS_SERVER ? "banner.server" : "banner.demo");
  if (isDemoDay) line += t("banner.demoDay", { date: shortDate(today) });
  const err = store.IS_SERVER && store.serverStatus().error;
  return <div className={`demo-banner${err ? " warn" : ""}`}>{err ? `${line} · ${t("banner.noServer", { msg: err })}` : line}</div>;
}
