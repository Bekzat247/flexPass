// Страница «Карта» (вкладка клиента): каталог настоящих мест Бишкека — фитнес, йога, пилатес — и залы FlexPass.
// Настоящие места — только факты из каталога (OpenStreetMap или со слов самого места): загрузки и цен у них нет,
// мы их не выдумываем. Цифры есть только у подключённых залов и у примеров (смоделированы — так и написано).
// Данные: каталог — /api/places или data/catalog.json; залы — те же данные сайта, что во вкладке «Залы».
import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "leaflet/dist/leaflet.css";
import Layout from "../components/Layout.jsx";
import FatalError from "../components/FatalError.jsx";
import { useLoad } from "../hooks/useSiteData.js";
import { useStore } from "../hooks/useStore.js";
import { loadSiteData, loadPlaces } from "../lib/data.js";
import { CENTER, TOP_N, mapItems, countByCategory, filterList, sortList } from "../components/map/mapLogic.js";
import SortPills from "../components/map/SortPills.jsx";
import GymMap from "../components/map/GymMap.jsx";
import MapList from "../components/map/MapList.jsx";

const BANNER = "Карта: настоящие места Бишкека из OpenStreetMap — без цифр; загрузка и цены — только у залов FlexPass";

export default function MapPage() {
  const store = useStore();
  const navigate = useNavigate();
  const places = useLoad("places", loadPlaces);
  const site = useLoad(store.siteKey(), loadSiteData);
  const [sort, setSort] = useState("near");
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);          // показать весь список, а не первые TOP_N
  const [origin, setOrigin] = useState(CENTER);   // откуда считаем «ближе»
  const [originNote, setOriginNote] = useState("«Ближе» — от центра Бишкека (площадь Ала-Тоо).");
  const mapRef = useRef(null);     // карта Leaflet
  const markersRef = useRef({});   // "kind-id" → точка на карте

  // Геолокация: только по кнопке и с разрешения браузера, никуда не отправляется
  function locate() {
    if (!navigator.geolocation) {
      setOriginNote("Браузер не умеет определять место — «ближе» считаем от центра Бишкека.");
      return;
    }
    setOriginNote("Спрашиваем разрешение браузера…");
    navigator.geolocation.getCurrentPosition((pos) => {
      const me = { lat: pos.coords.latitude, lon: pos.coords.longitude, label: "от вас" };
      setOrigin(me);
      setOriginNote("«Ближе» — от вас. Место остаётся в этом браузере и никуда не отправляется.");
      setSort("near");
      mapRef.current?.setView([me.lat, me.lon], 14);
    }, () => {
      setOriginNote("Нет разрешения на геолокацию — «ближе» считаем от центра Бишкека.");
    }, { timeout: 10000 });
  }

  // «На карте»: прокрутить к карте, приблизить точку и открыть её карточку
  function showOnMap(x) {
    const map = mapRef.current;
    const marker = markersRef.current[`${x.kind}-${x.id}`];
    if (!map || !marker) return;
    map.getContainer().scrollIntoView({ behavior: "smooth", block: "center" });
    map.setView(marker.getLatLng(), 17);
    marker.openPopup();
  }
  const openGym = (id) => navigate(`/?gym=${encodeURIComponent(id)}`);
  // «Это ваш зал? Подключить» — регистрация зала с этим местом (после входа кнопки нет: аккаунт уже есть)
  const connect = store.role() ? null : (placeId) => store.askLogin("gym", null, "gym", { placeId });

  const error = places.error || site.error;
  if (error) {
    return (
      <Layout banner={{ text: BANNER }} active="client" title="FlexPass — спортзалы, йога и пилатес Бишкека на карте" tabs>
        <main className="container"><FatalError error={error} /></main>
      </Layout>
    );
  }

  const ready = places.data && site.data;
  const items = ready ? mapItems(site.data.gyms, places.data.places) : [];
  const list = sortList(filterList(items, { category, query }), sort, origin);
  const shown = all ? list : list.slice(0, TOP_N);
  const me = origin === CENTER ? null : origin;
  const real = items.filter((x) => x.kind === "place").length;
  const hasGyms = items.some((x) => x.kind === "gym");

  return (
    <Layout banner={{ text: BANNER }} active="client" title="FlexPass — спортзалы, йога и пилатес Бишкека на карте" tabs>
      <main className="container">
        <h1 style={{ marginTop: 16 }}>Спортзалы, йога и пилатес Бишкека</h1>
        <p className="card map-note">
          <b>{ready ? `${real} настоящих мест` : "Настоящие места"} города — из OpenStreetMap:</b> название, адрес, часы, контакты.
          {" "}Они ещё не подключены к FlexPass, поэтому загрузки и цен у них нет — мы их не выдумываем.
          {" "}Загрузка, цены и бронь — у залов FlexPass; сейчас это залы-примеры <span className="pin-example inline" aria-hidden="true"></span> с выдуманными цифрами.
        </p>

        {ready && (
          <>
            <SortPills sort={sort} onSort={setSort} counts={countByCategory(items)} category={category}
              onCategory={setCategory} query={query} onQuery={setQuery} />
            <div className="row" style={{ flexWrap: "wrap", margin: "8px 0 12px" }}>
              <button className="btn ghost small" id="locate" onClick={locate}>Рядом со мной</button>
              <span className="muted small" id="originNote">{originNote}</span>
            </div>

            <GymMap list={list} me={me} mapRef={mapRef} markersRef={markersRef} onOpenGym={openGym} onConnect={connect} />
            <div className="legend">
              <span><i className="dot-place"></i>настоящее место — без цифр</span>
              <span><i className="pin-example inline"></i>пример — выдуманный зал, цифры смоделированы</span>
              {hasGyms && <span><i className="dot-gym"></i>подключён к FlexPass</span>}
              <span>нажмите на точку — адрес, часы и ссылки</span>
            </div>

            <section className="section">
              <h2 id="listTitle">{`Места · ${list.length}`}</h2>
              <p className="section-note" id="listNote">
                {`Сначала ${sort === "near" ? `ближайшие — ${origin.label}` : "по алфавиту"}. Данные OpenStreetMap могут быть неполными.`}
              </p>
              {list.length ? <MapList list={shown} onShow={showOnMap} onOpenGym={openGym} onConnect={connect} />
                : <p className="muted">Ничего не нашли. Измените поиск или вид.</p>}
              {!all && list.length > TOP_N && (
                <button className="btn ghost" style={{ marginTop: 12 }} onClick={() => setAll(true)}>Показать все</button>
              )}
              <p className="muted small" style={{ marginTop: 12 }}>
                Источник: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>, лицензия ODbL.
              </p>
            </section>
          </>
        )}
      </main>
    </Layout>
  );
}
