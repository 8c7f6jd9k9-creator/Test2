"use client";

import { useState } from "react";

export function PrivacyBar() {
  const [masked, setMasked] = useState(false);
  return (
    <>
      <div className="privacy-bar" aria-label="Быстрые действия приватности">
        <button className="ghost-button" type="button" onClick={() => setMasked(true)} aria-label="Скрыть интерфейс">
          ◌ Скрыть
        </button>
        <button
          className="ghost-button"
          type="button"
          onClick={() => window.location.replace("https://www.wikipedia.org/")}
          aria-label="Быстрый выход"
        >
          ↗ Быстрый выход
        </button>
      </div>
      {masked && (
        <div className="mask-screen" role="dialog" aria-modal="true" aria-label="Интерфейс скрыт">
          <div className="mask-card">
            <p className="eyebrow">Личные заметки</p>
            <h1>Сегодня</h1>
            <p>Интерфейс временно скрыт.</p>
            <button className="primary-button" type="button" onClick={() => setMasked(false)}>
              Вернуться к заметкам
            </button>
          </div>
        </div>
      )}
    </>
  );
}
