import { describe, expect, it } from "vitest";
import {
  ANALYTICS_CONSENT_VERSION,
  cookieDomains,
  createConsent,
  normalizeConsent,
} from "./analyticsConsent";

describe("ответ на вопрос об аналитике", () => {
  it("хранится с датой и версией текста", () => {
    expect(createConsent("accepted", new Date("2026-12-24T10:00:00Z"))).toEqual({
      answer: "accepted",
      date: "2026-12-24T10:00:00.000Z",
      version: ANALYTICS_CONSENT_VERSION,
    });
  });

  it("действует, пока не сменилась версия текста, сколько бы времени ни прошло", () => {
    const old = {
      answer: "declined",
      date: "2000-01-01T00:00:00.000Z",
      version: ANALYTICS_CONSENT_VERSION,
    };
    expect(normalizeConsent(old)).toEqual(old);
  });

  it.each([
    [
      "другая версия текста",
      { answer: "accepted", date: "x", version: ANALYTICS_CONSENT_VERSION + 1 },
    ],
    ["нет версии", { answer: "accepted", date: "x" }],
    ["нет даты", { answer: "accepted", version: ANALYTICS_CONSENT_VERSION }],
    ["незнакомый ответ", { answer: "maybe", date: "x", version: ANALYTICS_CONSENT_VERSION }],
    ["не объект", "accepted"],
    ["пусто", null],
  ])("спрашиваем заново: %s", (_, stored) => {
    expect(normalizeConsent(stored)).toBeNull();
  });
});

describe("домены, с которых удаляются cookie Метрики", () => {
  it("сам хост и все родительские, кроме зоны", () => {
    expect(cookieDomains("www.ratteart.ru")).toEqual(["", ".www.ratteart.ru", ".ratteart.ru"]);
  });

  it("у localhost только cookie без домена", () => {
    expect(cookieDomains("localhost")).toEqual([""]);
  });
});
