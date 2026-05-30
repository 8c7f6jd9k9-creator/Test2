"use client";

import { FormEvent, useState } from "react";
import { apiFetch } from "@/components/client-api";

export function JoinClient({ token }: { token: string }) {
  const [pseudonym, setPseudonym] = useState(""); const [pin, setPin] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const join = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setError("");
    try { const result = await apiFetch<{ roomId: string }>(`/api/invites/${encodeURIComponent(token)}/join`, { method: "POST", body: JSON.stringify({ pseudonym, pin }) }); window.location.href = `/room/${result.roomId}`; }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Не удалось использовать приглашение"); setBusy(false); }
  };
  return <section className="center-card glass-card"><p className="eyebrow">Одноразовое приглашение</p><h1>Присоединиться к комнате</h1><p className="muted">После входа ссылка перестанет работать. Ответы других участников останутся скрыты.</p><form className="form-stack" onSubmit={join}>
    <label>Ваш псевдоним, необязательно<input value={pseudonym} onChange={(e) => setPseudonym(e.target.value.slice(0, 32))} placeholder="Например, Луна" autoComplete="nickname" /></label>
    <label>PIN-код, если он установлен<input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))} placeholder="Необязательно" inputMode="numeric" /></label>
    <button className="primary-button" disabled={busy} type="submit">{busy ? "Вход…" : "Продолжить"}</button>
  </form>{error && <p className="error-banner" role="alert">{error}</p>}</section>;
}
