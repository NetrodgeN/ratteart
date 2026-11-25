import { expect, test } from "./fixtures";
import { firstInvalidField, parseTelegram, validateOrder } from "../src/lib/orderValidation";

/* Правила заявки без браузера: те же функции проверяет Server Action submitOrder,
   а форма до сервера с ошибкой не дойдёт — поэтому серверную защиту проверяем здесь напрямую */

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
};

const valid = {
  name: "E2E",
  email: "e2e@example.com",
  idea: "Тестовая идея",
  consent: "on",
};

test("правильная заявка проходит проверку", () => {
  expect(validateOrder(form(valid))).toEqual({});
});

test("почта с опечаткой отклоняется", () => {
  for (const email of ["e2e@example", "a@b", "без собаки.ru", "two words@mail.ru"]) {
    const errors = validateOrder(form({ ...valid, email }));
    expect(firstInvalidField(errors), email).toBe("email");
    expect(errors.email).toContain("Проверь почту");
  }
});

test("без согласия заявка отклоняется", () => {
  const { consent: _, ...withoutConsent } = valid;
  expect(firstInvalidField(validateOrder(form(withoutConsent)))).toBe("consent");
});

test("пустые обязательные поля — первым идёт верхнее на листе", () => {
  const errors = validateOrder(form({ name: " ", email: "", idea: "", consent: "" }));
  expect(Object.keys(errors).sort()).toEqual(["consent", "email", "idea", "name"]);
  expect(firstInvalidField(errors)).toBe("name");
});

test("к покупке готового чехла своё сообщение о пустом комментарии", () => {
  expect(validateOrder(form({ ...valid, idea: "", product: "1" })).idea).toBe(
    "Напиши пару слов к покупке",
  );
});

test("ник Telegram: принимаются @ник, ссылка и пустое поле", () => {
  expect(parseTelegram("")).toBe("");
  expect(parseTelegram(" @e2e_client ")).toBe("e2e_client");
  expect(parseTelegram("https://t.me/e2e_client/")).toBe("e2e_client");
  expect(parseTelegram("t.me/e2e_client")).toBe("e2e_client");
  expect(parseTelegram("@abc")).toBeNull();
  expect(parseTelegram("ник по-русски")).toBeNull();
  expect(firstInvalidField(validateOrder(form({ ...valid, telegram: "@abc" })))).toBe("telegram");
});
