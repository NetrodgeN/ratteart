/* Контакты художницы. Безопасно для клиентских компонентов */

/** Ник Сони в Telegram: туда клиент пишет первым после заявки */
export const TELEGRAM_USERNAME = "Sopunka";

/** Ссылка на личку Сони с готовым первым сообщением про номер заказа */
export const telegramOrderLink = (orderId: number) =>
    `https://t.me/${TELEGRAM_USERNAME}?text=${encodeURIComponent(`Привет! Мой заказ №${orderId}`)}`;
