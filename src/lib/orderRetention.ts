/* Срок хранения заказов: когда заказ закрыт и когда его пора удалить */

const CLOSED_STATUSES = new Set(["shipped", "cancelled"]);

/** Дата закрытия для заказа в статусе `status`; `current` — уже записанная дата, переход между закрытыми её не двигает */
export function closedAtFor(status: string, current: string | null | undefined, now = new Date()) {
  if (!CLOSED_STATUSES.has(status)) return null;
  return current ?? now.toISOString();
}

type RetentionOrder = {
  status?: string | null;
  createdAt?: string | null;
  closedAt?: string | null;
};

/** «Отправлен» — год после закрытия; «Новый» и «Отменён» — год с отправки заявки.
    Удаляет заказ человек, не таймер */
export function isDueForDeletion(order: RetentionOrder, now = new Date()) {
  const since =
    order.status === "shipped"
      ? order.closedAt
      : order.status === "new" || order.status === "cancelled"
        ? order.createdAt
        : null;
  if (!since) return false;
  const deadline = new Date(since);
  deadline.setUTCFullYear(deadline.getUTCFullYear() + 1);
  return now > deadline;
}
