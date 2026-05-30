"use client";

import { FormEvent, useState } from "react";
import { sections } from "@/lib/questions";
import { apiFetch } from "@/components/client-api";
import { InvitationList } from "@/components/InvitationList";

type CreatedRoom = {
  roomId: string;
  inviteCode: string;
  invitations: Array<{ slotNumber: number; inviteLink: string }>;
  expiresAt: string;
  kind: "COUPLE" | "GROUP_OF_FOUR";
  maxParticipants: number;
};

export function HomeClient() {
  const [kind, setKind] = useState<"COUPLE" | "GROUP_OF_FOUR">("COUPLE");
  const [testMode, setTestMode] = useState<"short" | "detailed" | "manual">("short");
  const [groupMatchPolicy, setGroupMatchPolicy] = useState<"ALL_FOUR_ONLY" | "ANONYMOUS_SUBGROUPS" | "DISCUSSION_ONLY">("ALL_FOUR_ONLY");
  const [ttlHours, setTtlHours] = useState<24 | 168 | 720>(168);
  const [pseudonym, setPseudonym] = useState("");
  const [pin, setPin] = useState("");
  const [deleteAfterViewing, setDeleteAfterViewing] = useState(false);
  const [noResultRetention, setNoResultRetention] = useState(false);
  const [revealAliasesOnMatches, setRevealAliasesOnMatches] = useState(false);
  const [selectedSections, setSelectedSections] = useState<string[]>(["A", "B", "D"]);
  const [created, setCreated] = useState<CreatedRoom | null>(null);
  const [joinCode, setJoinCode] = useState("");
  const [joinPseudonym, setJoinPseudonym] = useState("");
  const [joinPin, setJoinPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const create = async (event: FormEvent) => {
    event.preventDefault();
    setError(""); setBusy(true);
    try {
      const result = await apiFetch<CreatedRoom>("/api/rooms", {
        method: "POST",
        body: JSON.stringify({ pseudonym, kind, testMode, ttlHours, pin, deleteAfterViewing, noResultRetention, selectedSections, groupMatchPolicy, revealAliasesOnMatches }),
      });
      localStorage.setItem(`cc-invite-${result.roomId}`, JSON.stringify(result));
      setCreated(result);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось создать комнату");
    } finally { setBusy(false); }
  };

  const join = async (event: FormEvent) => {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const result = await apiFetch<{ roomId: string }>("/api/rooms/join", { method: "POST", body: JSON.stringify({ code: joinCode, pseudonym: joinPseudonym, pin: joinPin }) });
      window.location.href = `/room/${result.roomId}`;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Не удалось войти в комнату"); setBusy(false);
    }
  };

  const toggleSection = (id: string) => setSelectedSections((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id]);

  if (created) return (
    <section className="glass-card invitation-card">
      <p className="eyebrow">Приватная комната создана</p>
      <h1>{created.kind === "COUPLE" ? "Пригласите второго участника" : "Пригласите ещё трёх участников"}</h1>
      <p className="muted">Каждое приглашение одноразовое. Участники могут открыть его на своих устройствах.</p>
      <div className="code-box" aria-label="Код приглашения">{created.inviteCode}</div>
      <InvitationList invitations={created.invitations} />
      <div className="stack-row wrap">
        <button className="primary-button" type="button" onClick={() => (window.location.href = `/room/${created.roomId}`)}>Перейти к своей анкете</button>
      </div>
      <p className="tiny">Автоматическое удаление: {new Date(created.expiresAt).toLocaleString("ru-RU")}</p>
    </section>
  );

  return <>
    <section className="hero-grid">
      <div className="hero-copy">
        <p className="eyebrow">Только для совершеннолетних</p>
        <h1>Совпадения, о которых можно говорить спокойно</h1>
        <p className="lead">Независимые анкеты на разных устройствах. Никакого раскрытия личных отказов. Только взаимные темы и совместимые условия.</p>
        <div className="privacy-note"><strong>Приватность по умолчанию.</strong> Без имени, email, телефона, геолокации и фотографий. Можно использовать необязательный псевдоним.</div>
      </div>
      <div className="glass-card">
        <p className="eyebrow">Начать</p><h2>Создать приватную комнату</h2>
        <form className="form-stack" onSubmit={create}>
          <fieldset className="choice-cards"><legend>Формат комнаты</legend>
            <label className="choice-card"><input type="radio" checked={kind === "COUPLE"} onChange={() => setKind("COUPLE")} /> <span><b>Для пары</b><small>2 участника</small></span></label>
            <label className="choice-card"><input type="radio" checked={kind === "GROUP_OF_FOUR"} onChange={() => setKind("GROUP_OF_FOUR")} /> <span><b>Для четырёх участников</b><small>4 независимые анкеты</small></span></label>
          </fieldset>
          {kind === "GROUP_OF_FOUR" && <label>Правило групповых совпадений<select value={groupMatchPolicy} onChange={(e) => setGroupMatchPolicy(e.target.value as typeof groupMatchPolicy)}><option value="ALL_FOUR_ONLY">Только совпадения всех четырёх</option><option value="ANONYMOUS_SUBGROUPS">Анонимные подгруппы от двух участников</option><option value="DISCUSSION_ONLY">Только общие темы для разговора</option></select></label>}
          <label>Режим теста<select value={testMode} onChange={(e) => setTestMode(e.target.value as typeof testMode)}><option value="short">Короткий тест</option><option value="detailed">Подробный тест</option><option value="manual">Выбрать разделы</option></select></label>
          {testMode === "manual" && <fieldset className="checkbox-grid"><legend>Разделы</legend>{sections.map((section) => <label className="check-card" key={section.id}><input type="checkbox" checked={selectedSections.includes(section.id)} onChange={() => toggleSection(section.id)} /><span>{section.id}. {section.title}</span></label>)}</fieldset>}
          <label>Ваш псевдоним, необязательно<input value={pseudonym} onChange={(e) => setPseudonym(e.target.value.slice(0, 32))} placeholder="Например, Луна" autoComplete="nickname" /><span className="tiny">Он виден внутри комнаты, но не открывает доступ к ответам.</span></label>
          <label>Срок автоматического удаления<select value={ttlHours} onChange={(e) => setTtlHours(Number(e.target.value) as typeof ttlHours)}><option value={24}>Через 24 часа</option><option value={168}>Через 7 дней</option><option value={720}>Через 30 дней</option></select></label>
          <label>PIN комнаты, необязательно<input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))} placeholder="4–8 цифр" inputMode="numeric" /></label>
          <label className="inline-check"><input type="checkbox" checked={revealAliasesOnMatches} onChange={(e) => setRevealAliasesOnMatches(e.target.checked)} /> Разрешить показ псевдонимов рядом с совпадениями только при отдельном согласии участников</label>
          <label className="inline-check"><input type="checkbox" checked={deleteAfterViewing} onChange={(e) => setDeleteAfterViewing(e.target.checked)} /> Удалить комнату после первого просмотра результатов</label>
          <label className="inline-check"><input type="checkbox" checked={noResultRetention} onChange={(e) => setNoResultRetention(e.target.checked)} /> Не сохранять результаты после просмотра</label>
          <button className="primary-button" disabled={busy} type="submit">{busy ? "Создание…" : "Создать комнату"}</button>
        </form>
      </div>
    </section>
    <section className="glass-card join-card"><p className="eyebrow">Есть приглашение</p><h2>Войти по коду</h2><form className="join-form" onSubmit={join}>
      <input aria-label="Код приглашения" value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-F0-9]/g, "").slice(0, 8))} placeholder="Код приглашения" required />
      <input aria-label="Псевдоним" value={joinPseudonym} onChange={(e) => setJoinPseudonym(e.target.value.slice(0, 32))} placeholder="Псевдоним, необязательно" />
      <input aria-label="PIN-код" value={joinPin} onChange={(e) => setJoinPin(e.target.value.replace(/\D/g, "").slice(0, 8))} placeholder="PIN, если задан" inputMode="numeric" />
      <button className="secondary-button" disabled={busy} type="submit">Войти</button>
    </form></section>
    {error && <p className="error-banner" role="alert">{error}</p>}
  </>;
}
