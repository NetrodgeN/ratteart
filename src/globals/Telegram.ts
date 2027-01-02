import type { GlobalConfig } from "payload";
import { isLoggedIn } from "../access";

/** Секреты и разрешение запуска остаются на сервере. */
export const Telegram: GlobalConfig = {
  slug: "telegram",
  label: "Telegram",
  admin: { group: "Настройки" },
  access: { read: isLoggedIn, update: isLoggedIn },
  fields: [
    {
      name: "enabled",
      type: "checkbox",
      defaultValue: true,
      label: "Уведомления о новых заказах",
      admin: {
        description:
          "При выключении новые заказы поступают без уведомлений. Очередь приостанавливается до включения.",
      },
    },
    {
      name: "telegramConnection",
      type: "ui",
      admin: { components: { Field: "/components/TelegramField/TelegramField" } },
    },
  ],
};
