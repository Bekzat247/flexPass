// Страница «Зал» (кабинет): «сейчас в зале N», KPI, прогноз и факт, неделя по часам,
// брони и «Пришёл», цены и места, деньги, выплаты. Адрес: #/gym/g3 — зал g3.
// Без входа (и для клиента) — кабинет зала-примера «только просмотр»: всё видно, а вместо действий —
// «Зарегистрируйте свой зал». Владелец зала видит и меняет только свой зал (в том числе «на проверке»).
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { HOURS, CLASS_NAMES, TYPE_NAMES } from "../lib/config.js";
import { loadSiteData } from "../lib/data.js";
import * as store from "../lib/store.js";
import { useLoad } from "../hooks/useSiteData.js";
import { useStore } from "../hooks/useStore.js";
import { useClock } from "../hooks/useClock.js";
import Layout from "../components/Layout.jsx";
import FatalError from "../components/FatalError.jsx";
import Heatmap from "../components/Heatmap.jsx";
import SideNav from "../components/admin/SideNav.jsx";
import PeopleNow from "../components/admin/PeopleNow.jsx";
import Kpis from "../components/admin/Kpis.jsx";
import TodayChart from "../components/admin/TodayChart.jsx";
import Bookings from "../components/admin/Bookings.jsx";
import SettingsForm from "../components/admin/SettingsForm.jsx";
import Money from "../components/admin/Money.jsx";
import Payouts from "../components/admin/Payouts.jsx";
import GymProfile from "../components/admin/GymProfile.jsx";
import AccountCard from "../components/auth/AccountCard.jsx";
import { moneyVisits } from "../components/admin/logic.js";

const TITLE = "FlexPass — кабинет зала"; // заголовок вкладки браузера

export default function GymAdminPage() {
  const store = useStore(); // вошли или вышли — кабинет меняется
  const { data: site, error } = useLoad(store.siteKey(), loadSiteData);
  const { id } = useParams();
  const navigate = useNavigate();
  const own = store.role() === "gym" ? store.myGym() : null;
  // Какие залы можно открыть: владелец — только свой, остальные — залы-примеры (только просмотр)
  const gyms = !site ? [] : own ? site.gyms.filter((g) => g.id === own.id) : site.gyms.filter((g) => g.is_demo !== false);
  const gym = gyms.find((g) => g.id === id);

  // «/gym» без зала, чужой или неизвестный зал — открываем свой (или первый пример), без новой записи в истории
  useEffect(() => {
    if (site && !gym && gyms.length) navigate(`/gym/${gyms[0].id}`, { replace: true });
  }, [site, gym, gyms, navigate]);
  useEffect(() => { if (gym) store.watchGym(gym.id); }, [gym, store]);

  if (error) {
    return (
      <Layout active="gym" title={TITLE}>
        <div className="dash"><main className="dash-main"><FatalError error={error} /></main></div>
      </Layout>
    );
  }
  if (site && own && !gyms.length) {
    return (
      <Layout active="gym" title={TITLE}>
        <main className="container"><section className="card"><h2>Зал не найден</h2>
          <p className="muted small">Ваш зал закрыт или ещё загружается. Напишите команде FlexPass.</p></section>
        <AccountCard /></main>
      </Layout>
    );
  }
  if (!site || !gym) return <Layout active="gym" title={TITLE} />; // данные грузятся или меняем адрес

  return (
    <Layout banner={{ source: site.forecast.source, isDemoDay: site.isDemoDay, today: site.today }} active="gym" title={TITLE}>
      <div className="dash">
        {/* Зал запоминается в адресе; replace — как раньше, без новой записи в истории */}
        <SideNav gyms={gyms} gymId={gym.id} own={Boolean(own)} onSelect={(gymId) => navigate(`/gym/${gymId}`, { replace: true })} />
        {/* key: другой зал — все поля и сообщения начинаются заново */}
        <Dashboard key={gym.id} site={site} gym={gym} canManage={store.canManage(gym.id)} />
      </div>
    </Layout>
  );
}

// Всё про один зал
function Dashboard({ site, gym, canManage }) {
  const clock = useClock(); // раз в 30 секунд: «N мин назад», текущий час, «не пришёл»

  const forecastOf = (day) => site.forecast.gyms[gym.id][day];
  const todayPreds = forecastOf(site.today).load_pred;
  const predNow = HOURS.includes(clock.hour) ? todayPreds[HOURS.indexOf(clock.hour)] : 0;
  const statusOf = (b) => store.statusOf(b, site.today, clock.hour); // с учётом «не пришёл»
  const settings = store.gymSettings(gym);

  // Деньги: визиты «Пришёл», неявки и поздние отмены — за сегодня и за этот месяц
  const visits = moneyVisits(gym.id, statusOf);
  const today = visits.filter((v) => v.date === clock.date);
  const month = visits.filter((v) => v.date.slice(0, 7) === clock.date.slice(0, 7));

  const hours = `${String(gym.open_hour ?? 7).padStart(2, "0")}:00–${String((gym.close_hour ?? 22) + 1).padStart(2, "0")}:00`;
  const info = `${gym.district} · ${CLASS_NAMES[gym.class]} · ${TYPE_NAMES[gym.type]} · вместимость ${gym.capacity} · ${hours}`;

  return (
    <main className="dash-main">
      <div className="dash-title" id="secOverview">
        <div>
          <h1 id="gymName" style={{ fontSize: 32 }}>{gym.name}</h1>
          <div id="gymInfo" className="muted small">{info}</div>
          {gym.forecast_from && (
            <div className="muted small">Своей истории посещений у зала ещё нет — прогноз AI по похожему залу «{gym.forecast_from.name}» (синтетические данные).</div>
          )}
        </div>
      </div>

      {!canManage && <PreviewBanner />}
      {canManage && gym.status === "pending" && (
        <section className="card notice">
          <h2>На проверке</h2>
          <p className="small">Кабинет и настройки уже работают. Клиенты увидят зал и смогут бронировать, когда команда FlexPass проверит данные (обычно за 1 рабочий день).</p>
        </section>
      )}

      <DashboardBody site={site} gym={gym} canManage={canManage} clock={clock} predNow={predNow} statusOf={statusOf}
        settings={settings} today={today} month={month} forecastOf={forecastOf} />

      {canManage && store.IS_SERVER && <GymProfile gym={gym} />}
      {canManage && <AccountCard />}
    </main>
  );
}

// Плашка кабинета-примера: что это и как получить свой кабинет
function PreviewBanner() {
  const gymOwner = store.role() === "gym";
  return (
    <section className="card notice" id="previewBanner">
      <h2>Пример кабинета — только просмотр</h2>
      <p className="small">Так владелец зала видит брони, загрузку, доход и выплаты. Цифры зала-примера смоделированы (синтетические данные).</p>
      {!gymOwner && (
        <div className="row" style={{ flexWrap: "wrap", marginTop: 8 }}>
          <button className="btn" onClick={() => store.askLogin("gym", null, "gym")}>Зарегистрировать свой зал</button>
          <button className="btn ghost" onClick={() => store.askLogin("gym", null, "login")}>Уже есть аккаунт зала? Войти</button>
        </div>
      )}
    </section>
  );
}

// Кабинет: владельцу — с действиями, остальным — только просмотр
function DashboardBody({ site, gym, canManage, clock, predNow, statusOf, settings, today, month, forecastOf }) {
  return (
    <>
      <section className="kpis">
        <PeopleNow gym={gym} clock={clock} predNow={predNow} canManage={canManage} />
        <Kpis site={site} gym={gym} statusOf={statusOf} today={today} month={month} />
      </section>

      <div className="grid two">
        <TodayChart site={site} gym={gym} clock={clock} settings={settings} />
        <Bookings site={site} gym={gym} statusOf={statusOf} canManage={canManage} />
      </div>

      <section className="card" id="secWeek">
        <h2>Неделя: где пустые часы</h2>
        <p className="muted small" style={{ marginBottom: 12 }}>
          Прогноз AI загрузки на 7 дней, %. Зелёный — свободно, жёлтый — средне, красный — много людей, серый — час закрыт вами. Пустые часы можно отдать нашим клиентам.
        </p>
        <Heatmap id="heatmap" days={site.forecast.days} hours={HOURS} predsOf={(day) => forecastOf(day).load_pred}
          closedHours={settings.closed_hours} closedText="закрыт вами" />
      </section>

      <div className="grid two">
        <SettingsForm gym={gym} canManage={canManage} />
        <Money month={month} />
      </div>

      <Payouts site={site} gym={gym} statusOf={statusOf} />
    </>
  );
}
