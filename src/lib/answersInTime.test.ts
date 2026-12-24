import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { answersInTime } from "./answersInTime";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const after = (ms: number) => () => new Promise<void>((resolve) => setTimeout(resolve, ms));

test("ответ в пределах срока", async () => {
  const result = answersInTime(after(1999), 2000);
  await vi.advanceTimersByTimeAsync(2000);
  expect(await result).toBe(true);
});

test("ответ не успел", async () => {
  const result = answersInTime(after(2001), 2000);
  await vi.advanceTimersByTimeAsync(2000);
  expect(await result).toBe(false);
});

test("ошибка — не ответ", async () => {
  expect(await answersInTime(() => Promise.reject(new Error("нет связи")), 2000)).toBe(false);
});
