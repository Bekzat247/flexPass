// Внизу «Залов»: ссылка на каталог настоящих мест на карте (они не подключены — бронировать их нельзя).
import { Link } from "react-router-dom";
import { useLoad } from "../../hooks/useSiteData.js";
import { loadPlaces } from "../../lib/data.js";

export default function CatalogLink() {
  const { data } = useLoad("places", loadPlaces);
  const n = data ? data.places.filter((p) => !p.gym_id).length : null;
  return (
    <Link to="/map" className="card catalog-link" id="catalogLink">
      <b>{n ? `Ещё ${n} настоящих мест Бишкека — на карте` : "Настоящие места Бишкека — на карте"}</b>
      <span className="muted small">Фитнес, йога и пилатес из OpenStreetMap: адреса, часы, контакты. Они ещё не подключены к FlexPass — загрузки, цен и брони у них нет.</span>
    </Link>
  );
}
