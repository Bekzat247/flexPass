// Окно входа и регистрации — одно на весь сайт (его рисует Layout). Открывается кнопкой «Войти» в шапке
// и любым действием, которому нужен аккаунт (store.withLogin): после входа действие выполняется.
// Шаги регистрации: роль → телефон или email → код → пароль → данные (клиент: имя, год рождения,
// фитнес-профиль; зал: данные зала) → согласие. «Забыли пароль?»: телефон или email → код → новый пароль.
// Демо-режим (GitHub Pages без сервера): регистрации нет, есть «Войти как демо-клиент / демо-зал».
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Modal from "../Modal.jsx";
import GymFields, { EMPTY_GYM } from "./GymFields.jsx";
import { useStore } from "../../hooks/useStore.js";
import { DISTRICTS, GOALS, INTERESTS, TIMES, PASSWORD_MIN, MIN_AGE } from "../../lib/config.js";

const MAX_FILE = 5 * 1024 * 1024;

// Телефон: +996 и 9 цифр (как проверяет сервер) — подсказка до отправки
const phoneOk = (s) => {
  let d = s.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("996")) d = d.slice(3);
  else if (d.length === 10 && d.startsWith("0")) d = d.slice(1);
  return d.length === 9;
};

function DemoChoice({ store, onDone }) {
  return (
    <>
      <p>Регистрация работает в серверной версии FlexPass. Здесь — демо: всё хранится только в этом браузере.</p>
      <div className="role-cards">
        <button className="role-card" onClick={() => { store.demoSignIn("client"); onDone(); }}>
          <b>Войти как демо-клиент</b><span className="muted small">баланс 1 500 сом, брони и отмены</span>
        </button>
        <button className="role-card" onClick={() => { store.demoSignIn("gym"); onDone("/gym"); }}>
          <b>Войти как демо-зал</b><span className="muted small">кабинет зала-примера: «Пришёл», цены, выплаты</span>
        </button>
      </div>
      <p className="muted small" style={{ marginTop: 12 }}>Пометка «демо»: деньги и брони ненастоящие.</p>
    </>
  );
}

function LoginStep({ store, go, onDone }) {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const u = await store.signIn(login, password);
      onDone(u.role === "gym" ? "/gym" : null);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <form className="settings" onSubmit={submit}>
      <label>Телефон или email<input value={login} onChange={(e) => setLogin(e.target.value)} autoComplete="username" placeholder="+996 555 123 456 или name@gmail.com" required /></label>
      <label>Пароль<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></label>
      <div className="error">{error}</div>
      <button className="btn big" disabled={busy}>Войти</button>
      <div className="auth-links">
        <button type="button" className="link-btn" onClick={() => go({ step: "contact", purpose: "reset" })}>Забыли пароль?</button>
        <button type="button" className="link-btn" onClick={() => go({ step: "role" })}>Нет аккаунта? Зарегистрироваться</button>
      </div>
    </form>
  );
}

function RoleStep({ want, go }) {
  return (
    <>
      {want === "client" && <p className="muted small">Чтобы забронировать или пополнить баланс, нужен аккаунт клиента.</p>}
      {want === "gym" && <p className="muted small">Управлять залом может только его владелец: зарегистрируйте свой зал.</p>}
      <div className="role-cards">
        <button className="role-card" onClick={() => go({ step: "contact", purpose: "signup", role: "client" })}>
          <b>Я клиент</b><span className="muted small">бронирую визиты в разные залы с одного баланса</span>
        </button>
        <button className="role-card" onClick={() => go({ step: "contact", purpose: "signup", role: "gym" })}>
          <b>У меня зал / я владелец бизнеса</b><span className="muted small">продаю пустые часы, сам ставлю цены</span>
        </button>
      </div>
      <div className="auth-links">
        <button type="button" className="link-btn" onClick={() => go({ step: "login" })}>Уже есть аккаунт? Войти</button>
      </div>
    </>
  );
}

function ContactStep({ store, flow, go }) {
  const [channel, setChannel] = useState(flow.channel || "phone");
  const [login, setLogin] = useState(flow.login || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (channel === "phone" && !phoneOk(login)) return setError("Номер — +996 и 9 цифр, например +996 555 123 456.");
    setBusy(true);
    setError("");
    try {
      const sent = await store.requestCode(flow.purpose, login);
      go({ step: "code", channel, login, sent, sentAt: Date.now() });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  const work = flow.role === "gym" ? "рабочий " : "";
  return (
    <form className="settings" onSubmit={submit}>
      <div className="tabs">
        <button type="button" className={channel === "phone" ? "pill active" : "pill"} onClick={() => { setChannel("phone"); setLogin(""); }}>Телефон</button>
        <button type="button" className={channel === "email" ? "pill active" : "pill"} onClick={() => { setChannel("email"); setLogin(""); }}>Email</button>
      </div>
      {channel === "phone"
        ? <label>{`Номер телефона (${work}номер)`}<input type="tel" value={login} onChange={(e) => setLogin(e.target.value)} placeholder="+996 555 123 456" autoComplete="tel" required /></label>
        : <label>{`Email (${work}почта)`}<input type="email" value={login} onChange={(e) => setLogin(e.target.value)} placeholder="name@gmail.com" autoComplete="email" required /></label>}
      <p className="muted small">Пришлём код из 6 цифр. {flow.purpose === "reset" ? "По нему зададите новый пароль." : "Один номер или email — один аккаунт."}</p>
      <div className="error">{error}</div>
      <button className="btn big" disabled={busy}>Получить код</button>
      <div className="auth-links">
        <button type="button" className="link-btn" onClick={() => go({ step: flow.purpose === "reset" ? "login" : "role" })}>Назад</button>
      </div>
    </form>
  );
}

function CodeStep({ store, flow, go }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const wait = Math.max(0, Math.ceil((flow.sentAt + flow.sent.resend_in * 1000 - now) / 1000));
  const sms = flow.channel === "phone";

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await store.verifyCode(flow.purpose, flow.login, code);
      go({ step: "password", ticket: r.ticket });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  async function resend() {
    setError("");
    try {
      const sent = await store.requestCode(flow.purpose, flow.login);
      go({ sent, sentAt: Date.now() });
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <form className="settings" onSubmit={submit}>
      <p>Код отправлен на <b>{flow.sent.target}</b>. Он действует {Math.round(flow.sent.expires_in / 60)} минут.</p>
      {flow.sent.test_mode && (
        <div className="test-code" role="status">
          <b>{sms ? "Тестовый режим: SMS ещё не подключены" : "Тестовый режим: письма ещё не подключены"}</b>
          <span>Ваш код: <span className="num">{flow.sent.test_code}</span></span>
        </div>
      )}
      <label>Код подтверждения
        <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric"
          autoComplete="one-time-code" placeholder="6 цифр" required />
      </label>
      <div className="error">{error}</div>
      <button className="btn big" disabled={busy || code.length !== 6}>Подтвердить</button>
      <div className="auth-links">
        <button type="button" className="link-btn" disabled={wait > 0} onClick={resend}>{wait > 0 ? `Новый код — через ${wait} с` : "Отправить код ещё раз"}</button>
        <button type="button" className="link-btn" onClick={() => go({ step: "contact" })}>Изменить {sms ? "номер" : "email"}</button>
      </div>
    </form>
  );
}

function PasswordStep({ store, flow, go, onDone }) {
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (p1.length < PASSWORD_MIN) return setError(`Пароль — не короче ${PASSWORD_MIN} символов.`);
    if (p1 !== p2) return setError("Пароли не совпадают.");
    if (flow.purpose === "signup") return go({ step: flow.role === "gym" ? "gym" : "about", password: p1 });
    setBusy(true);
    try {
      const u = await store.resetPassword(flow.ticket, p1);
      onDone(u.role === "gym" ? "/gym" : null);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <form className="settings" onSubmit={submit}>
      <label>{flow.purpose === "reset" ? "Новый пароль" : "Придумайте пароль"}
        <input type="password" value={p1} onChange={(e) => setP1(e.target.value)} autoComplete="new-password" required />
      </label>
      <label>Повторите пароль<input type="password" value={p2} onChange={(e) => setP2(e.target.value)} autoComplete="new-password" required /></label>
      <p className="muted small">Не короче {PASSWORD_MIN} символов. Мы храним только его хэш — сам пароль не видит никто.</p>
      <div className="error">{error}</div>
      <button className="btn big" disabled={busy}>{flow.purpose === "reset" ? "Сохранить и войти" : "Дальше"}</button>
    </form>
  );
}

function Consent({ checked, onChange }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>Я согласен(на) с <Link to="/terms" target="_blank">Условиями использования</Link> и{" "}
        <Link to="/privacy" target="_blank">Политикой конфиденциальности</Link></span>
    </label>
  );
}

function NameFields({ form, set }) {
  return (
    <div className="price-fields">
      <label>Имя<input value={form.first_name} onChange={(e) => set({ first_name: e.target.value })} autoComplete="given-name" maxLength={40} required /></label>
      <label>Фамилия<input value={form.last_name} onChange={(e) => set({ last_name: e.target.value })} autoComplete="family-name" maxLength={40} required /></label>
    </div>
  );
}

const toggle = (list, x) => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

function AboutStep({ store, flow, onDone }) {
  const [form, setForm] = useState({ first_name: "", last_name: "", birth_year: "", consent: false,
    profile: { goal: "", interests: [], times: [], district: "" } });
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setProfile = (patch) => setForm((f) => ({ ...f, profile: { ...f.profile, ...patch } }));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!form.consent) return setError("Отметьте согласие с условиями и политикой конфиденциальности.");
    setBusy(true);
    setError("");
    try {
      await store.register({ ticket: flow.ticket, role: "client", password: flow.password, ...form,
        birth_year: Number(form.birth_year), profile: { ...form.profile, goal: form.profile.goal || null, district: form.profile.district || null } });
      onDone(null);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  const p = form.profile;
  return (
    <form className="settings" onSubmit={submit}>
      <NameFields form={form} set={set} />
      <label>Год рождения<input type="number" inputMode="numeric" min="1920" max={new Date().getFullYear()} value={form.birth_year}
        onChange={(e) => set({ birth_year: e.target.value })} placeholder="например, 2005" required /></label>
      <p className="muted small">FlexPass — с {MIN_AGE} лет.</p>
      <fieldset>
        <legend>Фитнес-профиль (необязательно)</legend>
        <p className="muted small">По нему «AI советует» подберёт залы и время. Здоровье, вес и рост не спрашиваем.</p>
        <label>Цель
          <select value={p.goal} onChange={(e) => setProfile({ goal: e.target.value })}>
            <option value="">— не важно —</option>
            {Object.entries(GOALS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <div className="small muted">Интересно</div>
        <div className="checks">
          {Object.entries(INTERESTS).map(([k, v]) => (
            <label className="check" key={k}><input type="checkbox" checked={p.interests.includes(k)} onChange={() => setProfile({ interests: toggle(p.interests, k) })} />{v}</label>
          ))}
        </div>
        <div className="small muted">Удобное время</div>
        <div className="checks">
          {Object.entries(TIMES).map(([k, v]) => (
            <label className="check" key={k}><input type="checkbox" checked={p.times.includes(k)} onChange={() => setProfile({ times: toggle(p.times, k) })} />{v}</label>
          ))}
        </div>
        <label>Район Бишкека
          <select value={p.district} onChange={(e) => setProfile({ district: e.target.value })}>
            <option value="">— любой —</option>
            {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
      </fieldset>
      <Consent checked={form.consent} onChange={(consent) => set({ consent })} />
      <div className="error">{error}</div>
      <button className="btn big" disabled={busy}>Зарегистрироваться</button>
    </form>
  );
}

function GymStep({ store, flow, onDone }) {
  const [form, setForm] = useState({ first_name: "", last_name: "", consent: false });
  const [gym, setGym] = useState({ ...EMPTY_GYM, place_id: flow.placeId || null });
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  function pickFile(e) {
    const f = e.target.files[0] || null;
    if (f && f.size > MAX_FILE) { setError("Файл больше 5 МБ."); e.target.value = ""; return; }
    setError("");
    setFile(f);
  }
  async function submit(e) {
    e.preventDefault();
    if (!form.consent) return setError("Отметьте согласие с условиями и политикой конфиденциальности.");
    setBusy(true);
    setError("");
    try {
      await store.register({ ticket: flow.ticket, role: "gym", password: flow.password, ...form, gym });
    } catch (err) {
      setError(err.message);
      setBusy(false);
      return;
    }
    if (file) await store.uploadDocument(file).catch(() => {}); // документ можно загрузить и потом, в кабинете
    onDone("/gym");
  }
  return (
    <form className="settings" onSubmit={submit}>
      <p className="muted small">Контактное лицо</p>
      <NameFields form={form} set={set} />
      <GymFields value={gym} onChange={setGym} />
      <label>Фото или скан документа (необязательно): JPG, PNG или PDF до 5 МБ
        <input type="file" accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf" onChange={pickFile} />
      </label>
      <p className="muted small">Документ хранится только на сервере FlexPass и виден только команде. После регистрации зал будет «На проверке»: кабинет и настройки уже работают, клиенты увидят зал, когда команда проверит данные.</p>
      <Consent checked={form.consent} onChange={(consent) => set({ consent })} />
      <div className="error">{error}</div>
      <button className="btn big" disabled={busy}>Зарегистрировать зал</button>
    </form>
  );
}

const TITLES = {
  demo: "Вход в демо", login: "Вход", role: "Регистрация", contact: "Регистрация", code: "Код подтверждения",
  password: "Пароль", about: "О вас", gym: "Данные зала",
};

function Body({ store, prompt, onClose }) {
  const navigate = useNavigate();
  const first = !store.IS_SERVER ? "demo" : prompt.start === "gym" ? "contact" : prompt.start;
  const [flow, setFlow] = useState({ step: first, purpose: first === "contact" ? "signup" : null,
    role: prompt.start === "gym" ? "gym" : null, placeId: prompt.placeId || null });
  const go = (patch) => setFlow((f) => ({ ...f, ...patch }));
  function onDone(path) {
    store.closeLogin(true);
    if (path) navigate(path);
  }
  const title = flow.purpose === "reset" && ["contact", "code", "password"].includes(flow.step) ? "Новый пароль"
    : flow.step === "contact" && flow.role === "gym" ? "Регистрация зала" : TITLES[flow.step];
  const props = { store, flow, go, onDone };
  return (
    <>
      <div className="modal-head">
        <h3>{title}</h3>
        <button className="close" aria-label="Закрыть" onClick={onClose}>×</button>
      </div>
      {flow.step === "demo" && <DemoChoice store={store} onDone={onDone} />}
      {flow.step === "login" && <LoginStep {...props} />}
      {flow.step === "role" && <RoleStep want={prompt.want} go={go} />}
      {flow.step === "contact" && <ContactStep {...props} />}
      {flow.step === "code" && <CodeStep {...props} />}
      {flow.step === "password" && <PasswordStep {...props} />}
      {flow.step === "about" && <AboutStep {...props} />}
      {flow.step === "gym" && <GymStep {...props} />}
    </>
  );
}

export default function AuthModal() {
  const store = useStore();
  const prompt = store.loginPrompt();
  const close = () => store.closeLogin(false);
  return (
    <Modal open={Boolean(prompt)} onClose={close} className="modal auth-modal" id="authModal">
      {prompt && <Body store={store} prompt={prompt} onClose={close} />}
    </Modal>
  );
}
