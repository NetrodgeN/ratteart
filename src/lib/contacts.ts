/* Контакты художницы. Безопасно для клиентских компонентов */

/** Ник Сони в Telegram: туда клиент пишет первым после заявки */
export const TELEGRAM_USERNAME = "Sopunka";

export const TELEGRAM_CHANNEL_URL = "https://t.me/RatteArtCases";

/** Ссылка на личку Сони с готовым первым сообщением про номер заказа */
export const telegramOrderLink = (orderId: number) =>
  `https://t.me/${TELEGRAM_USERNAME}?text=${encodeURIComponent(`Привет! Мой заказ №${orderId}`)}`;
