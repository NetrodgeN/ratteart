/** Цена в рублях: 1 500 ₽. Отдельно от content.ts — его нельзя импортировать в клиентские компоненты */
export const formatPrice = (value: number) => `${value.toLocaleString("ru-RU")} ₽`;
