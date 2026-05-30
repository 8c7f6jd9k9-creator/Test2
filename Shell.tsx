import type { ReactNode } from "react";
import { PrivacyBar } from "@/components/PrivacyBar";
import { ThemeToggle } from "@/components/ThemeToggle";

export function Shell({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  return (
    <main className={compact ? "app-shell compact" : "app-shell"}>
      <header className="topbar">
        <a className="brand" href="/" aria-label="Совпадение: главная страница">
          <span className="brand-mark">✦</span>
          <span>Совпадение</span>
        </a>
        <ThemeToggle />
      </header>
      {children}
      <PrivacyBar />
    </main>
  );
}
