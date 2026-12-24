import type { GlobalConfig } from "payload";
import { isLoggedIn } from "../access";

/** Данные оператора персональных данных для юридических страниц и подвала.
    Живут только в базе: репозиторий публичный, в код, тесты и seed их не вписываем */
export const Operator: GlobalConfig = {
  slug: "operator",
  label: "Оператор",
  admin: {
    group: "Настройки",
    description: "Эти данные видят все: они выводятся в политике и в подвале сайта",
  },
  access: { read: isLoggedIn, update: isLoggedIn },
  fields: [
    { name: "fullName", label: "ФИО", type: "text" },
    { name: "inn", label: "ИНН", type: "text" },
    {
      name: "email",
      label: "Email",
      type: "email",
      admin: { description: "Для обращений. Пока пусто, в подвале показывается только Telegram" },
    },
  ],
};
