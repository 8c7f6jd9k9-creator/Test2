"use client";

import { useEffect, useMemo, useState } from "react";
import { sections } from "@/lib/questions";
import type { Answer, AnswerLevel, PublicMatchResult, SafetyChoice } from "@/lib/types";
import { apiFetch } from "@/components/client-api";
import { InvitationList } from "@/components/InvitationList";

type Status = {
  roomId: string;
  kind: "COUPLE" | "GROUP_OF_FOUR";
  maxParticipants: number;
  groupMatchPolicy: "ALL_FOUR_ONLY" | "ANONYMOUS_SUBGROUPS" | "DISCUSSION_ONLY";
  joiningClosed: boolean;
  revealAliasesOnMatches: boolean;
  expiresAt: string;
  testMode: string;
  selectedSections: string[];
  participant: { slotNumber: number; pseudonym: string; completed: boolean };
  participants: Array<{ slotNumber: number; pseudonym: string; completed: boolean; isCurrentParticipant: boolean }>;
  occupiedSlots: number;
  freeSlots: number;
  completedCount: number;
  resultsReady: boolean;
  diagnosticConsent: { enabled: boolean; expiresAt?: string; usedAt?: string };
};

const AGREEMENT = [
  "Мне исполнилось 18 лет.",
  "Я прохожу тест добровольно и могу прекратить его в любой момент.",
  "Я понимаю, что совпадение интересов не является согласием на конкретное действие.",
  "Я не возражаю против спокойного обсуждения совпавших желаний.",
  "Любое действие возможно только после отдельного взаимного согласия непосредственно перед реализацией.",
  "Любой участник может изменить решение в любой момент без объяснения причины.",
  "Я буду уважать границы других участников и не использовать результаты для давления.",
  "Я понимаю, что согласие недействительно в состоянии, мешающем принять осознанное решение.",
  "Участие третьих лиц возможно только после их отдельного добровольного согласия.",
  "Приложение не заменяет личное обсуждение и правила безопасности.",
];

const levelOptions: Array<[AnswerLevel, string]> = [
  ["interested", "Да, мне это интересно"],
  ["open_to_discuss", "Возможно, готов(а) обсудить"],
  ["fantasy_only", "Только как фантазия, без желания реализовывать"],
  ["not_interested", "Нет, это не для меня"],
  ["hard_limit", "Это моя жесткая граница"],
  ["unsure", "Пока не знаю"],
  ["skip", "Предпочитаю пропустить вопрос"],
];
const choiceOptions: Array<[SafetyChoice, string]> = [["yes", "Да"], ["discuss", "Нужно обсудить"], ["no", "Нет"], ["not_applicable", "Не относится к ситуации"]];

export function RoomClient({ roomId }: { roomId: string }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [checks, setChecks] = useState<boolean[]>(Array(10).fill(false));
  const [allowReveal, setAllowReveal] = useState(false);
  const [results, setResults] = useState<PublicMatchResult | null>(null);
  const [newInvites, setNewInvites] = useState<Array<{ slotNumber: number; inviteLink: string }>>([]);
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const draftKey = `cc-draft-${roomId}`;

  const loadStatus = async () => {
    try { setStatus(await apiFetch<Status>(`/api/rooms/${roomId}`)); } catch (reason) { setError(reason instanceof Error ? reason.message : "Комната недоступна"); }
  };
  useEffect(() => { void loadStatus(); const timer = window.setInterval(loadStatus, 7000); return () => window.clearInterval(timer); }, [roomId]);
  useEffect(() => { const raw = localStorage.getItem(draftKey); if (raw) { try { setAnswers(JSON.parse(raw) as Record<string, Answer>); } catch {} } }, [draftKey]);
  useEffect(() => { if (Object.keys(answers).length) localStorage.setItem(draftKey, JSON.stringify(answers)); }, [answers, draftKey]);
  useEffect(() => { if (status?.resultsReady) void loadResults(); }, [status?.resultsReady]);

  const visibleSections = useMemo(() => sections.filter((section) => status?.selectedSections.includes(section.id)).map((section) => ({ ...section, questions: section.questions.filter((question) => status?.testMode !== "short" || question.short) })), [status]);
  const setAnswer = (questionId: string, patch: Partial<Answer>) => setAnswers((current) => ({ ...current, [questionId]: { questionId, level: "skip", ...current[questionId], ...patch } }));
  const toggleCondition = (questionId: string, item: string) => { const current = answers[questionId]?.conditions ?? []; setAnswer(questionId, { conditions: current.includes(item) ? current.filter((value) => value !== item) : [...current, item] }); };
  const toggleRole = (questionId: string, item: string) => { const current = answers[questionId]?.rolePreferences ?? []; setAnswer(questionId, { rolePreferences: current.includes(item) ? current.filter((value) => value !== item) : [...current, item] }); };

  const submit = async () => {
    if (!checks.every(Boolean)) { setError("Подтвердите каждый пункт соглашения."); return; }
    setBusy(true); setError("");
    try { const next = await apiFetch<Status>(`/api/rooms/${roomId}/answers`, { method: "POST", body: JSON.stringify({ agreementChecks: checks, allowMatchIdentityReveal: allowReveal, answers: Object.values(answers) }) }); localStorage.removeItem(draftKey); setStatus(next); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Не удалось сохранить анкету"); }
    finally { setBusy(false); }
  };
  const loadResults = async () => { try { setResults(await apiFetch<PublicMatchResult>(`/api/rooms/${roomId}/results`)); } catch {} };
  const reveal = async (matchId: string, revealMembership: boolean) => { await apiFetch(`/api/matches/${matchId}/reveal-consent`, { method: "POST", body: JSON.stringify({ roomId, revealMembership }) }); await loadResults(); };
  const removeRoom = async () => { if (!window.confirm("Необратимо удалить комнату и все данные?")) return; await apiFetch(`/api/rooms/${roomId}`, { method: "DELETE" }); localStorage.removeItem(draftKey); window.location.href = "/"; };
  const addInvite = async () => { const invite = await apiFetch<{ slotNumber: number; inviteLink: string }>(`/api/rooms/${roomId}/invites`, { method: "POST" }); setNewInvites((items) => [...items, invite]); };

  if (!status) return <section className="glass-card"><h1>Загрузка комнаты…</h1>{error && <p className="error-banner">{error}</p>}</section>;
  if (results) return <Results roomId={roomId} result={results} onReveal={reveal} onDelete={removeRoom} />;
  if (status.participant.completed) return <section className="glass-card center-card"><p className="eyebrow">Ответы скрыты и сохранены</p><h1>Ожидаем остальных участников</h1><p className="lead">Завершено анкет: {status.completedCount} из {status.maxParticipants}</p><StatusList status={status} /><button className="secondary-button" onClick={loadStatus}>Обновить статус</button>{status.resultsReady && <button className="primary-button" onClick={loadResults}>Показать совпадения</button>}<button className="danger-button" onClick={removeRoom}>Удалить комнату</button></section>;

  return <>
    <section className="glass-card room-header"><div><p className="eyebrow">Приватная комната · {status.kind === "COUPLE" ? "для пары" : "для четырёх участников"}</p><h1>{status.participant.pseudonym}</h1><p className="muted">Ваши ответы нельзя получить через интерфейс другого участника.</p></div><div className="stat-pill">Заполнено: {status.completedCount} / {status.maxParticipants}</div></section>
    {status.participant.slotNumber === 1 && status.freeSlots > 0 && <section className="glass-card"><h2>Приглашения</h2><p className="muted">Создайте новую одноразовую ссылку для свободного места. Ссылка подходит для другого устройства.</p><button className="secondary-button" onClick={addInvite}>Создать ссылку приглашения</button>{newInvites.length > 0 && <InvitationList invitations={newInvites} />}</section>}
    <section className="glass-card"><p className="eyebrow">Обязательное соглашение</p><h2>Перед началом подтвердите каждый пункт</h2><div className="agreement-list">{AGREEMENT.map((text, index) => <label className="inline-check" key={text}><input type="checkbox" checked={checks[index]} onChange={(e) => setChecks((items) => items.map((value, i) => i === index ? e.target.checked : value))} /> {text}</label>)}</div></section>
    {visibleSections.map((section) => <section className="glass-card" key={section.id}><p className="eyebrow">Раздел {section.id}</p><h2>{section.title}</h2>{section.notice && <p className="notice">{section.notice}</p>}<div className="question-list">{section.questions.map((question) => {
      const answer = answers[question.id] ?? { questionId: question.id, level: "skip" as AnswerLevel };
      const blocked = ["not_interested", "hard_limit", "skip"].includes(answer.level) || ["no", "not_applicable"].includes(answer.choice ?? "");
      return <article className="question-card" key={question.id}><h3>{question.title}</h3>{question.photoVideo && <p className="warning">Создание и хранение материалов допустимо только при отдельном явном согласии. По умолчанию пункт выключен.</p>}
        {question.answerMode === "yes_no_discuss" ? <select value={answer.choice ?? "not_applicable"} onChange={(e) => setAnswer(question.id, { choice: e.target.value as SafetyChoice })}>{choiceOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select> : <select value={answer.level} onChange={(e) => setAnswer(question.id, { level: e.target.value as AnswerLevel })}>{levelOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select>}
        {!blocked && question.conditionOptions?.length ? <fieldset className="checkbox-grid"><legend>Подходящие условия</legend>{question.conditionOptions.map((item) => <label className="check-card" key={item}><input type="checkbox" checked={answer.conditions?.includes(item) ?? false} onChange={() => toggleCondition(question.id, item)} /> {item}</label>)}</fieldset> : null}
        {!blocked && question.roleOptions?.length ? <fieldset className="checkbox-grid"><legend>Подходящие варианты</legend>{question.roleOptions.map((item) => <label className="check-card" key={item}><input type="checkbox" checked={answer.rolePreferences?.includes(item) ?? false} onChange={() => toggleRole(question.id, item)} /> {item}</label>)}</fieldset> : null}
        {answer.level === "fantasy_only" && <label className="inline-check"><input type="checkbox" checked={answer.revealFantasyOnMatch ?? false} onChange={(e) => setAnswer(question.id, { revealFantasyOnMatch: e.target.checked })} /> Разрешаю показать как общую фантазию при совпадении</label>}
        {question.customText && !blocked && <><textarea value={answer.customText ?? ""} onChange={(e) => setAnswer(question.id, { customText: e.target.value.slice(0, 500) })} placeholder="Необязательный собственный вариант" /><label className="inline-check"><input type="checkbox" checked={answer.revealCustomTextOnMatch ?? false} onChange={(e) => setAnswer(question.id, { revealCustomTextOnMatch: e.target.checked })} /> Разрешаю показать текст только при совпадении категории</label></>}
      </article>;
    })}</div></section>)}
    <section className="glass-card"><label className="inline-check"><input type="checkbox" checked={allowReveal} onChange={(e) => setAllowReveal(e.target.checked)} /> Разрешаю показать мой псевдоним рядом с совпадением только при совместимом разрешении других участников этого совпадения.</label><p className="tiny">Черновик временно хранится только на этом устройстве. Удалите его, если устройством пользуются другие люди.</p><div className="stack-row wrap"><button className="primary-button" disabled={busy} onClick={submit}>{busy ? "Сохранение…" : "Завершить и скрыть ответы"}</button><button className="ghost-button" onClick={() => { localStorage.removeItem(draftKey); setAnswers({}); }}>Удалить локальный черновик</button><button className="danger-button" onClick={removeRoom}>Удалить комнату</button></div>{error && <p className="error-banner">{error}</p>}</section>
  </>;
}

function StatusList({ status }: { status: Status }) { return <div className="status-grid">{status.participants.map((item) => <div className="status-card" key={item.slotNumber}><b>{item.pseudonym}</b><span>{item.completed ? "Анкета завершена" : "Ожидается заполнение"}</span></div>)}</div>; }

function Results({ roomId, result, onReveal, onDelete }: { roomId: string; result: PublicMatchResult; onReveal: (id: string, value: boolean) => Promise<void>; onDelete: () => Promise<void> }) {
  const [tab, setTab] = useState("mutual_interest");
  const tabs = [["mutual_interest", "Взаимно интересно"], ["discussion", "Можно обсудить"], ["shared_fantasy", "Общие фантазии"], ["compatible_condition", "Важные условия"]] as const;
  const visible = result.matches.filter((match) => match.category === tab);
  return <section className="glass-card"><p className="eyebrow">Результаты комнаты</p><h1>Найдено совпадений: {result.matches.length}</h1><p className="notice">{result.safetyNotice}</p><div className="tabs">{tabs.map(([key, label]) => <button className={tab === key ? "tab active" : "tab"} key={key} onClick={() => setTab(key)}>{label}</button>)}</div><div className="result-list">{visible.length === 0 ? <p className="muted">В этом разделе пока нет совпадений.</p> : visible.map((match) => <article className="result-card" key={match.id}><p className="eyebrow">{match.sectionTitle}</p><h3>{match.title}</h3><p className="muted">Совпало у {match.participantCount} участников.</p>{match.membershipVisible && <p><b>С кем совпало:</b> {match.revealedPseudonyms?.join(", ")}</p>}{!match.membershipVisible && match.currentParticipantIsMember && <button className="secondary-button" onClick={() => onReveal(match.id, !match.currentParticipantRevealConsent)}>{match.currentParticipantRevealConsent ? "Отозвать разрешение на показ псевдонима" : "Разрешить показать мой псевдоним"}</button>}{match.compatibleConditions?.length ? <ul>{match.compatibleConditions.map((item) => <li key={item}>{item}</li>)}</ul> : null}</article>)}</div><p className="tiny">Комната: {roomId}</p><button className="danger-button" onClick={onDelete}>Удалить комнату и результаты</button></section>;
}
