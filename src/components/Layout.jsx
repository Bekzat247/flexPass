// Общая рамка страниц: плашка «демо / сервер», шапка (логотип, Клиент · Зал, тема, «Войти» или имя),
// окно входа и регистрации и, для страниц клиента, нижнее меню из 4 вкладок.
//   banner — свойства для <DemoBanner> ({ source, isDemoDay, today } или { text })
//   active — какой пункт шапки подсвечен: "client" | "gym"
//   tabs   — показать нижнее меню клиента
//   title  — заголовок вкладки браузера (по умолчанию — t("site.title"))
import { useEffect } from "react";
import { Link } from "react-router-dom";
import * as store from "../lib/store.js";
import DemoBanner from "./DemoBanner.jsx";
import ThemePicker from "./ThemePicker.jsx";
import LangPicker from "./LangPicker.jsx";
import { t } from "../i18n/index.js";
import BottomNav from "./BottomNav.jsx";
import AccountButton from "./auth/AccountButton.jsx";
import AuthModal from "./auth/AuthModal.jsx";

async function resetDemo() {
  if (!window.confirm(t("nav.resetDemoConfirm"))) return;
  await store.resetDemo();
  window.location.reload();
}

export default function Layout({ banner = {}, active, tabs = false, title, children }) {
  const pageTitle = title || t("site.title");
  useEffect(() => { document.title = pageTitle; }, [pageTitle]);

  // Отступ снизу под нижнее меню (CSS body.has-tabs)
  useEffect(() => {
    document.body.classList.toggle("has-tabs", tabs);
    return () => document.body.classList.remove("has-tabs");
  }, [tabs]);

  const link = (to, name, text) => <Link to={to} className={active === name ? "active" : undefined}>{text}</Link>;
  const role = store.role(); // после входа в шапке только свой раздел
  const home = role === "gym" ? "/gym" : "/";
  return (
    <>
      <DemoBanner {...banner} />
      <header className="topbar">
        <Link className="logo" to={home}>Flex<span>Pass</span></Link>
        <nav aria-label={t("nav.sections")}>
          {role !== "gym" && link("/", "client", t("nav.client"))}
          {role !== "client" && link("/gym", "gym", t("nav.gym"))}
        </nav>
        <ThemePicker />
        <LangPicker />
        <AccountButton />
        {/* На сервере данные общие (PostgreSQL) — сбрасывать из браузера нечего */}
        {!store.IS_SERVER && <button className="link-btn" onClick={resetDemo}>{t("nav.resetDemo")}</button>}
      </header>
      {tabs && <BottomNav />}
      {children}
      <AuthModal />
    </>
  );
}
