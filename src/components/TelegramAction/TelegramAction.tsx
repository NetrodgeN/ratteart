"use client";
import { useState } from "react";
import AdminButton from "@/components/Button/AdminButton";
import type { DeliveryState } from "@/lib/telegramOutbox";

const statuses: Record<DeliveryState, string> = {
  pending: "Ожидает отправки",
  sending: "Отправляется",
  manual: "Отправляется",
  sent: "Отправлено",
  retry: "Повторная попытка",
  failed: "Ошибка доставки",
  stopped: "Отправка остановлена",
};

type Info = { state: DeliveryState; attempts: number; sent_at: string | null; enabled: boolean };
type Props = { order?: { id: number; info: Info } };

/** Карточка получает весь результат повтора сразу, без перезагрузки и потери несохранённых правок. */
export default function TelegramAction({ order }: Props) {
  const [message, setMessage] = useState("");
  const [info, setInfo] = useState(order?.info);
  async function run() {
    setMessage("");
    try {
      const response = await fetch(order ? "/api/telegram/retry" : "/api/telegram/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: order?.id, attempts: info?.attempts }),
      });
      if (order) {
        if (response.status === 409) {
          setMessage("Повтор недоступен. Обновите страницу.");
          return;
        }
        const result = await response.json();
        if (!result?.state) throw Error("Нет состояния доставки");
        setInfo(result);
      } else
        setMessage(
          response.ok
            ? "Проверочное сообщение отправлено"
            : "Не удалось отправить сообщение. Проверьте настройки бота.",
        );
    } catch {
      setMessage("Не удалось подтвердить отправку. Обновите страницу.");
    }
  }
  return (
    <section>
      <div role="status">
        {info && (
          <>
            <strong>Telegram · {statuses[info.state]}</strong>
            <p>Попыток — {info.attempts}</p>
            {info.sent_at && (
              <p>
                {new Date(info.sent_at).toLocaleString("ru-RU", { timeZone: "Europe/Moscow" })} МСК
              </p>
            )}
          </>
        )}
        {message && <p>{message}</p>}
      </div>
      {(!order || (info?.state === "failed" && info.enabled)) && (
        <AdminButton action={run}>
          {order ? "Отправить повторно" : "Проверить Telegram"}
        </AdminButton>
      )}
    </section>
  );
}
