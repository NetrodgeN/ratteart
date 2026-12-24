"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import Button from "@/components/Button/Button";
import type { ConsentAnswer } from "@/lib/analyticsConsent";
import { answerConsent, syncAnalytics } from "@/lib/analyticsCounter";
import { trackTelegramClicks } from "@/lib/analyticsGoals";
import { analyticsAvailable, consentStore, settingsStore } from "@/lib/analyticsState";
import { useBrowserStore } from "@/lib/useBrowserStore";
import { useBrowserValue } from "@/lib/useBrowserValue";
import "./AnalyticsConsent.css";

/** Согласие на аналитику: плашка внизу, пока посетитель не ответил или открыл «Настройки cookie».
    Она же сообщает счётчику о переходах. Стоит после контента (PageLayout): так её держит position: sticky */
export default function AnalyticsConsent() {
  const pathname = usePathname();
  const consent = useBrowserStore(consentStore);
  const opener = useBrowserStore(settingsStore);
  // Ответ есть только в браузере: на сервере и при гидратации баннера нет, иначе он мигал бы
  const ready = useBrowserValue(() => analyticsAvailable, false);
  const plate = useRef<HTMLElement>(null);

  // consent — в зависимостях: ответ могли дать и в другой вкладке
  useEffect(syncAnalytics, [pathname, consent]);

  useEffect(trackTelegramClicks, []);

  useEffect(() => {
    if (opener) plate.current?.focus();
  }, [opener]);

  if (!ready || (consent && !opener)) return null;

  const answer = (value: ConsentAnswer) => {
    answerConsent(value);
    settingsStore.set(null);
    opener?.focus();
  };

  return (
    <section
      ref={plate}
      className="consent"
      aria-label="Согласие на аналитику"
      tabIndex={-1}>
      <p className="consent-text">
        Включить Яндекс Метрику? Она ставит cookie и записывает действия на страницах (Вебвизор).{" "}
        <Link href="/cookies">Подробнее</Link>
        {consent && (
          <span className="consent-state">
            Сейчас аналитика {consent.answer === "accepted" ? "включена" : "выключена"}.
          </span>
        )}
      </p>
      {/* Кнопки одинаковые: отказаться так же легко, как согласиться */}
      <div className="consent-actions">
        <Button
          size="sm"
          onClick={() => answer("accepted")}>
          Принять
        </Button>
        <Button
          size="sm"
          onClick={() => answer("declined")}>
          Отказаться
        </Button>
      </div>
    </section>
  );
}
