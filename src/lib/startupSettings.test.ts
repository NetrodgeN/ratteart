import { expect, test } from "vitest";
import { initialAdmin, requireSettings } from "./startupSettings";

const env = {
  DATABASE_URL: "postgres://db",
  PAYLOAD_SECRET: "secret",
  SITE_URL: "https://example.test",
};

test("все обязательные настройки заданы", () => {
  expect(() => requireSettings(env)).not.toThrow();
});

test("ошибка называет недостающую переменную", () => {
  expect(() => requireSettings({ ...env, SITE_URL: undefined })).toThrow(
    "Не заданы переменные окружения: SITE_URL",
  );
});

test("пустая и пробельная строки — не настройка; называются все недостающие", () => {
  expect(() => requireSettings({ ...env, DATABASE_URL: "", PAYLOAD_SECRET: "  " })).toThrow(
    "Не заданы переменные окружения: DATABASE_URL, PAYLOAD_SECRET",
  );
});

test("первый админ берётся из INITIAL_ADMIN_*", () => {
  expect(
    initialAdmin({ INITIAL_ADMIN_EMAIL: "a@example.test", INITIAL_ADMIN_PASSWORD: " pass word " }),
  ).toEqual({ email: "a@example.test", password: " pass word " });
});

test("без пароля первого админа ошибка называет только его", () => {
  expect(() => initialAdmin({ INITIAL_ADMIN_EMAIL: "a@example.test" })).toThrow(
    /: INITIAL_ADMIN_PASSWORD$/,
  );
});

test("без обеих переменных ошибка называет обе", () => {
  expect(() => initialAdmin({})).toThrow(/: INITIAL_ADMIN_EMAIL, INITIAL_ADMIN_PASSWORD$/);
});

test("SITE_URL без http(s) — ошибка: из него не построить ни одной ссылки", () => {
  for (const SITE_URL of ["example.test", "example.test:443"]) {
    expect(() => requireSettings({ ...env, SITE_URL })).toThrow(
      "SITE_URL должен начинаться с http:// или https://",
    );
  }
});

test("SITE_URL, который не разобрать как адрес, — ошибка", () => {
  for (const SITE_URL of ["https://", "http://exa mple.test"]) {
    expect(() => requireSettings({ ...env, SITE_URL })).toThrow("SITE_URL");
  }
});
