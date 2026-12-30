import { describe, expect, it } from "vitest";
import { firstInvalidField, parseTelegram, validateOrder } from "./orderValidation";

const form = (fields: Record<string, string | Blob>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
};

const valid = {
  name: "Аня",
  email: "anya@example.com",
  telegram: "@anya_cases",
  phoneModel: "iPhone 16",
  idea: "Котик на луне",
  policy: "on",
  consent: "on",
};

describe("validateOrder", () => {
  it("правильная заявка — без ошибок", () => {
    expect(validateOrder(form(valid))).toEqual({});
  });

  it("покупка готового чехла без модели телефона — без ошибок: модель известна по чехлу", () => {
    const { phoneModel: _, ...purchase } = valid;
    expect(validateOrder(form({ ...purchase, product: "7" }))).toEqual({});
  });

  it("пустая форма — ошибки у всех обязательных полей", () => {
    expect(validateOrder(new FormData())).toEqual({
      name: "Напиши, как к тебе обращаться",
      email: "Без почты я не смогу ответить",
      telegram: "Оставь ник в Telegram",
      phoneModel: "Напиши модель телефона",
      policy: "Отметь, что прочитал(а) документы",
      consent: "Поставь галочку согласия",
    });
  });

  it("поля из одних пробелов считаются пустыми", () => {
    const errors = validateOrder(
      form({ ...valid, name: "   ", email: " \t ", telegram: " @ ", phoneModel: "  " }),
    );
    expect(errors.name).toBe("Напиши, как к тебе обращаться");
    expect(errors.telegram).toBe("Оставь ник в Telegram");
    expect(errors.phoneModel).toBe("Напиши модель телефона");
    expect(errors.email).toBe("Без почты я не смогу ответить");
  });

  it.each(["", "\n"])("свой дизайн без пожеланий (%j) — без ошибок", (idea) => {
    expect(validateOrder(form({ ...valid, idea }))).toEqual({});
  });

  it("пробелы вокруг почты не мешают проверке", () => {
    expect(validateOrder(form({ ...valid, email: "  anya@example.com  " })).email).toBeUndefined();
  });

  it("файл вместо текста в поле считается пустым полем (запрос в обход формы)", () => {
    const errors = validateOrder(form({ ...valid, name: new Blob(["Аня"]) }));
    expect(errors.name).toBe("Напиши, как к тебе обращаться");
  });

  it.each([
    "anya@example",
    "a@b",
    "без-собаки.ru",
    "без собаки.ru",
    "two words@mail.ru",
    "@example.com",
    "anya@.com",
    "anya@@example.com",
    "anya@example.com и ещё текст",
  ])("почта %j с опечаткой отклоняется", (email) => {
    expect(validateOrder(form({ ...valid, email })).email).toBe("Похоже, в почте опечатка");
  });

  it("неверный ник Telegram — ошибка у поля telegram", () => {
    expect(validateOrder(form({ ...valid, telegram: "@abc" })).telegram).toBe(
      "Ник: латиница, цифры и _, 5–32",
    );
  });

  it.each(["", "\n"])("при покупке готового чехла комментарий обязателен (%j)", (idea) => {
    expect(validateOrder(form({ ...valid, idea, product: "7" })).idea).toBe(
      "Напиши пару слов к покупке",
    );
  });

  it("product из одних пробелов — это не покупка", () => {
    expect(validateOrder(form({ ...valid, idea: "", phoneModel: "", product: "  " }))).toEqual({
      phoneModel: "Напиши модель телефона",
    });
  });

  it.each(["a@b.c", "first.last@mail.example.ru", "anya+cases@yandex.ru"])(
    "почта %j принимается",
    (email) => {
      expect(validateOrder(form({ ...valid, email })).email).toBeUndefined();
    },
  );

  it.each(["", "off", "true", "1", "ON"])(
    "отметка %j о политике не принимается — только «on»",
    (policy) => {
      expect(validateOrder(form({ ...valid, policy })).policy).toBe(
        "Отметь, что прочитал(а) документы",
      );
    },
  );

  it.each(["", "off", "true", "1", "ON"])("согласие %j не принимается — только «on»", (consent) => {
    expect(validateOrder(form({ ...valid, consent })).consent).toBe("Поставь галочку согласия");
  });
});

describe("parseTelegram", () => {
  it.each([
    ["anya_cases", "anya_cases"],
    ["@anya_cases", "anya_cases"],
    ["  @anya_cases  ", "anya_cases"],
    ["t.me/anya_cases", "anya_cases"],
    ["https://t.me/anya_cases", "anya_cases"],
    ["http://t.me/anya_cases", "anya_cases"],
    ["https://www.t.me/anya_cases", "anya_cases"],
    ["https://telegram.me/anya_cases", "anya_cases"],
    ["HTTPS://T.ME/Anya_Cases", "Anya_Cases"],
    ["https://t.me/anya_cases///", "anya_cases"],
  ])("%j → %j", (input, nick) => {
    expect(parseTelegram(input)).toBe(nick);
  });

  it("пустое поле — пустая строка, а не ошибка", () => {
    expect(parseTelegram("")).toBe("");
    expect(parseTelegram("   ")).toBe("");
    expect(parseTelegram("@")).toBe("");
    expect(parseTelegram("https://t.me/")).toBe("");
  });

  it("длина ника: от 5 до 32 символов", () => {
    expect(parseTelegram("abcd")).toBeNull();
    expect(parseTelegram("abcde")).toBe("abcde");
    expect(parseTelegram("a".repeat(32))).toBe("a".repeat(32));
    expect(parseTelegram("a".repeat(33))).toBeNull();
  });

  it.each([
    "ник_по_русски",
    "anya-cases",
    "anya.cases",
    "anya cases",
    "@@anya_cases",
    "example.com/anya_cases",
  ])("%j — не ник", (input) => {
    expect(parseTelegram(input)).toBeNull();
  });

  it("префикс t.me срезается только в начале", () => {
    expect(parseTelegram("anya_t.me/cases")).toBeNull();
  });

  it("@ срезается только в начале, а не посреди ника", () => {
    expect(parseTelegram("anya@cases")).toBeNull();
  });

  it("слэши срезаются только в конце, а не посреди ника", () => {
    expect(parseTelegram("anya/cases")).toBeNull();
    expect(parseTelegram("https://t.me/anya/cases")).toBeNull();
  });
});

describe("firstInvalidField", () => {
  it("в пустой форме первым подсвечивается имя — верхнее поле на листе", () => {
    expect(firstInvalidField(validateOrder(new FormData()))).toBe("name");
  });

  it("подсвечивается верхнее поле с ошибкой, а не первое по порядку ключей", () => {
    expect(firstInvalidField({ consent: "x", idea: "x", telegram: "x" })).toBe("telegram");
    expect(firstInvalidField({ consent: "x", email: "x" })).toBe("email");
  });

  it("у правильной заявки подсвечивать нечего", () => {
    expect(firstInvalidField(validateOrder(form(valid)))).toBeUndefined();
  });
});
