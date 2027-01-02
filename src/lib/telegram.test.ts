import { expect, test } from "vitest";
import { telegramSettings, orderMessage, sendTelegram, retrySeconds } from "./telegram";

test("разрешение сервера отдельно от наличия реквизитов", () => {
  expect(telegramSettings({})).toEqual({ enabled: false });
  expect(telegramSettings({ TELEGRAM_NOTIFICATIONS_ENABLED: "true" })).toEqual({ enabled: true });
  expect(
    telegramSettings({
      TELEGRAM_NOTIFICATIONS_ENABLED: "true",
      TELEGRAM_BOT_TOKEN: "123:fake",
      TELEGRAM_CHAT_ID: "42",
    }),
  ).toEqual({ enabled: true, credentials: { token: "123:fake", chatId: "42" } });
});

test("свой дизайн без уровня и макета, время в Москве и только разрешённые поля", () => {
  const order = {
    id: 384721,
    createdAt: "2027-01-02T15:42:00Z",
    name: "E2E Клиент",
    idea: "секрет",
    references: [],
    preview: null,
  };
  expect(orderMessage(order)).toBe(
    "🎨 Новый заказ №384721\nСвой дизайн\nСложность — Не указана\nМакет — Нет\nРеференсы — 0\n\n🕐 2 января, 18:42 МСК",
  );
});

test("кнопка ведёт в карточку, сообщение отправляется обычным текстом", async () => {
  const settings = { enabled: true, credentials: { token: "123:fake", chatId: "42" } };
  let body;
  const result = await sendTelegram("Новый заказ", 384721, settings, async (_url, options) => {
    if (typeof options?.body !== "string") throw Error("Ожидается JSON");
    body = JSON.parse(options.body);
    return Response.json({ ok: true, result: { message_id: 1 } });
  });
  expect(result).toEqual({ ok: true });
  expect(body).toEqual({
    chat_id: "42",
    text: "Новый заказ",
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: "Открыть в админке",
            url: expect.stringMatching(/\/admin\/collections\/orders\/384721$/),
          },
        ],
      ],
    },
  });
});

test("задержка Telegram имеет приоритет, тайм-аут не раскрывает токен", async () => {
  const settings = { enabled: true, credentials: { token: "123:fake", chatId: "42" } };
  expect(
    await sendTelegram("Проверка", undefined, settings, async () => {
      throw Error("Timeout 123:fake");
    }),
  ).toEqual({ ok: false, error: "network" });
  const result = await sendTelegram("Проверка", undefined, settings, async () =>
    Response.json({ ok: false, parameters: { retry_after: 200 } }, { status: 429 }),
  );
  expect(result).toEqual({ ok: false, error: "telegram", retryAfter: 200 });
  expect(retrySeconds(1, 200)).toBe(200);
  expect([1, 2, 3, 4, 5, 6, 7].map((n) => retrySeconds(n))).toEqual([
    30, 120, 300, 900, 1800, 3600, 3600,
  ]);
});

test("при отсутствии токена нет сетевого запроса", async () => {
  let requested = false;
  const result = await sendTelegram(
    "Проверка",
    undefined,
    { enabled: true, credentials: undefined },
    async () => {
      requested = true;
      throw Error();
    },
  );
  expect(requested).toBe(false);
  expect(result).toEqual({ ok: false, error: "settings" });
});
