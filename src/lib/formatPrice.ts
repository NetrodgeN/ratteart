/** Цена в рублях: 1 500 ₽. Отдельно от content.ts — его нельзя импортировать в клиентские компоненты */
export const formatPrice = (value: number) => `${value.toLocaleString("ru-RU")} ₽`;

/** Настоящая цена из админки: число больше нуля. Пустое, 0 и отрицательное не показываем — «0 ₽» хуже, чем ничего */
export const isRealPrice = (value: number | null | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0;

/** Самая низкая настоящая цена для «от N ₽». Нет ни одной — null, и строку с ценой не показываем */
export const lowestPrice = (values: (number | null | undefined)[]): number | null => {
  const real = values.filter(isRealPrice);
  return real.length > 0 ? Math.min(...real) : null;
};
