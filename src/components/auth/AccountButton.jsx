// Шапка: «Войти» — или, после входа, имя и меню (профиль, выйти).
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../../hooks/useStore.js";

export default function AccountButton() {
  const store = useStore();
  const navigate = useNavigate();
  const u = store.user();
  if (!u) {
    return <button className="btn small login-btn" onClick={() => store.askLogin(null, null, "login")}>Войти</button>;
  }
  async function out(e) {
    e.currentTarget.closest("details").open = false;
    await store.signOut();
    navigate("/");
  }
  const close = (e) => { e.currentTarget.closest("details").open = false; };
  return (
    <details className="account-menu">
      <summary aria-label="Меню аккаунта">{u.first_name || u.name}{u.is_demo ? " · демо" : ""}</summary>
      <div className="account-pop">
        <div className="muted small">{u.role === "gym" ? "Владелец зала" : "Клиент"}</div>
        <Link to={u.role === "gym" ? "/gym" : "/profile"} onClick={close}>Профиль</Link>
        <button className="link-btn" onClick={out}>Выйти</button>
      </div>
    </details>
  );
}
