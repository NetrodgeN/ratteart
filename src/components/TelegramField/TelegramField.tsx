import type { UIFieldServerProps } from "payload";
import { telegramSettings, fakeTelegram } from "@/lib/telegram";
import { deliveryInfo } from "@/lib/telegramOutbox";
import TelegramAction from "../TelegramAction/TelegramAction";

/** Сервер передаёт в браузер только состояние доставки. */
export default async function TelegramField({
  payload,
  id,
  req,
  collectionSlug,
}: UIFieldServerProps) {
  const { enabled, credentials } = telegramSettings();
  if (collectionSlug !== "orders") {
    return (
      <div>
        <p>
          {!enabled
            ? "Отключено на сервере"
            : fakeTelegram()
              ? "Тестовый режим"
              : credentials
                ? "Реквизиты бота заданы"
                : "Проверьте токен и идентификатор чата на сервере"}
        </p>
        {req.user?.role === "admin" && enabled && <TelegramAction />}
      </div>
    );
  }
  if (!id) return null;
  const info = await deliveryInfo(payload, Number(id));
  if (!info) return <p>Telegram · Без уведомления</p>;
  return (
    <TelegramAction
      key={`${id}-${info.attempts}-${info.state}`}
      order={{
        id: Number(id),
        info: {
          ...info,
          enabled: enabled && info.enabled,
          sent_at: info.sent_at ? new Date(info.sent_at).toISOString() : null,
        },
      }}
    />
  );
}
