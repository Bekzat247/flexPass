// Серверный режим: бэкенд FastAPI + PostgreSQL (папка backend/, BACKEND.md).
// Сайт сам понимает, где API:
//  - сайт открыт с бэкенда (http://127.0.0.1:8000 или адрес Cloudflare Tunnel) — бэкенд вставляет
//    в страницу <meta name="flexpass-api" content="same-origin">, API на том же адресе;
//  - сайт на GitHub Pages или npm run dev — адрес API в ссылке: ?api=https://….trycloudflare.com
//    (браузер его запоминает), ?api=off — забыть и вернуться в демо-режим.
// Нет ни того, ни другого — демо-режим (localStorage).
import { has, lang, t } from "../i18n/index.js";

const KEY = "fp_api_url";

function detect() {
  if (typeof document === "undefined") return "";   // тесты Vitest без браузера — демо-режим
  const meta = document.querySelector('meta[name="flexpass-api"]')?.getAttribute("content");
  if (meta === "same-origin") return location.origin;
  if (meta) return meta.replace(/\/+$/, "");
  const param = new URLSearchParams(location.search).get("api");
  try {
    if (param === "off") localStorage.removeItem(KEY);
    else if (param && /^https?:\/\//.test(param)) localStorage.setItem(KEY, param.replace(/\/+$/, ""));
    return localStorage.getItem(KEY) || "";
  } catch {
    return param && /^https?:\/\//.test(param) ? param.replace(/\/+$/, "") : "";
  }
}

export const API_BASE = detect();
export const IS_SERVER = Boolean(API_BASE);

// Ошибка API с текстом для человека. Бэкенд отвечает { ok: false, error: код, message: текст по-русски, …числа }.
// По-русски показываем точный текст сервера; на кыргызском и английском — текст по коду из словаря (err.<код>).
function errorText(status, data) {
  if (typeof data.text === "string") return data.text;   // текст уже на языке сайта (нет связи)
  const code = data.error;
  if (code && (lang() !== "ru" || typeof data.message !== "string") && has(`err.${code}`)) return t(`err.${code}`, data);
  if (typeof data.message === "string" && lang() === "ru") return data.message;
  return status === 422 ? t("fatal.check") : t("fatal.serverError", { status });
}
export class ApiError extends Error {
  constructor(status, data = {}) {
    const text = errorText(status, data);
    super(text);
    this.status = status;
    this.code = data.error || null;
    this.data = data;
  }
}

// Запрос к API. token — токен сессии (заголовок Authorization: Bearer …).
// body — объект (уйдёт как JSON); raw — файл (уйдёт как есть, например фото документа зала).
export async function api(path, { method = "GET", body, raw, token } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (raw !== undefined) headers["Content-Type"] = raw.type || "application/octet-stream";
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method, headers, cache: "no-store", body: raw !== undefined ? raw : body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (err) {
    throw new ApiError(0, { text: t("fatal.noConnection", { msg: err.message }) });
  }
  const isJson = (res.headers.get("content-type") || "").includes("json");
  if (!res.ok) throw new ApiError(res.status, isJson ? await res.json() : {});
  return isJson ? res.json() : res;
}
