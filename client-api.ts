"use client";

const readCookie = (name: string): string | undefined =>
  document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`))
    ?.split("=")[1];

export const ensureCsrf = async (): Promise<string> => {
  const existing = readCookie("cc_csrf");
  if (existing) return decodeURIComponent(existing);
  const response = await fetch("/api/csrf", { cache: "no-store" });
  if (!response.ok) throw new Error("Не удалось получить защитный токен");
  const data = (await response.json()) as { csrfToken: string };
  return data.csrfToken;
};

export const apiFetch = async <T>(url: string, init: RequestInit = {}): Promise<T> => {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) headers.set("x-csrf-token", await ensureCsrf());
  if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const response = await fetch(url, { ...init, headers, cache: "no-store" });
  const payload = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(payload.error ?? "Запрос не выполнен");
  return payload;
};
