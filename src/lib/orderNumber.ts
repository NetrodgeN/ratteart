import { randomInt } from "node:crypto";

const MIN = 100_000;
const MAX = 999_999;

/**
 * Случайный шестизначный номер заказа: по своему номеру нельзя угадать соседний, как у 1, 2, 3.
 * isTaken — занят ли номер: занятый не отдаём, пробуем другой
 */
export async function newOrderNumber(
  isTaken: (id: number) => Promise<boolean>,
  random: () => number = () => randomInt(MIN, MAX + 1),
): Promise<number> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const id = random();
    if (!(await isTaken(id))) return id;
  }
  throw new Error("Не удалось подобрать свободный номер заказа");
}
