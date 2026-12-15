// Страница платёжного провайдера (#/pay/<id>). Сейчас это наша тестовая заглушка: банк не подключён,
// деньги не списываются, кнопки «Оплатить» / «Отмена» сообщают серверу итог — как вебхук банка.
// Полей карты нет и не будет: в настоящей версии здесь будет страница банка, карту вводят только там.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Layout from "../components/Layout.jsx";
import * as store from "../lib/store.js";
import { useStore } from "../hooks/useStore.js";
import { METHODS, STATUS_NAMES } from "../lib/payments.js";
import { som } from "../lib/format.js";

const TEST_TEXT = "Тестовый режим: банк ещё не подключён, деньги не списываются";

function Line({ name, children }) {
  return <div className="pay-line"><span className="muted">{name}</span><span>{children}</span></div>;
}

export default function PayPage() {
  const { id } = useParams();
  const s = useStore();
  const signedIn = s.role() === "client";
  const [payment, setPayment] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!signedIn) return;
    let alive = true;
    store.getPayment(id).then((p) => alive && setPayment(p))
      .catch((err) => alive && setError(err.status === 404 ? "Такого платежа нет — или он не ваш." : err.message));
    return () => { alive = false; };
  }, [id, signedIn]);

  async function finish(result) {
    setBusy(true);
    setError("");
    try {
      setPayment(await store.finishTestPayment(id, result));
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  let body;
  if (!signedIn) {
    body = (
      <>
        <p>Платёж виден только тому, кто его создал.</p>
        <button className="btn" onClick={() => store.askLogin("client", null, "login")}>Войти</button>
      </>
    );
  } else if (!payment) {
    body = <p className={error ? "warn" : "muted"}>{error || "Загружаем платёж…"}</p>;
  } else {
    const m = METHODS[payment.method];
    body = (
      <>
        <Line name="Получатель">FlexPass</Line>
        <Line name="Платёж">{payment.number}</Line>
        <Line name="Способ">{m ? `${m.name} (${m.note})` : payment.method}</Line>
        <Line name="Сумма"><b>{som(payment.amount)}</b></Line>
        {payment.bonus > 0 && <Line name="Бонус FlexPass">+{som(payment.bonus)}</Line>}
        <Line name="Статус"><span id="payStatus">{STATUS_NAMES[payment.status] || payment.status}</span></Line>
        {payment.status === "created" && (
          <>
            <p className="muted small" style={{ marginTop: 12 }}>
              В настоящей версии здесь будет страница банка: номер карты, срок и CVV вводят только там.
              FlexPass данные карты не видит и не хранит.
            </p>
            <div className="modal-actions">
              <button className="btn ghost" id="payCancel" disabled={busy} onClick={() => finish("cancel")}>Отмена</button>
              <button className="btn" id="payOk" disabled={busy} onClick={() => finish("pay")}>Оплатить {som(payment.amount)}</button>
            </div>
          </>
        )}
        {payment.status === "paid" && <p className="ok pay-result">Оплачено. На баланс зачислено {som(payment.amount + payment.bonus)}.</p>}
        {payment.status === "cancelled" && <p className="pay-result">Платёж отменён — деньги не списаны, баланс не изменился.</p>}
        {error && <p className="warn small">{error}</p>}
        {payment.status !== "created" && (
          <div className="modal-actions">
            <Link className="btn ghost" to="/profile">Чеки в «Профиле»</Link>
            <Link className="btn" to="/">К залам</Link>
          </div>
        )}
      </>
    );
  }

  return (
    <Layout banner={{ text: TEST_TEXT }} active="client" title="Оплата — FlexPass (тестовый режим)">
      <main className="container pay-page">
        <div className="test-code pay-test" role="note"><b>{TEST_TEXT}.</b>
          <span>Это тестовая страница платёжного провайдера. Настоящий банк подключим после договора.</span></div>
        <section className="card">
          <h2>Оплата пополнения</h2>
          {body}
        </section>
      </main>
    </Layout>
  );
}
