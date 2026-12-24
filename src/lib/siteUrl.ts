/* Абсолютный адрес страницы или файла сайта. SITE_URL читается при каждом вызове, поэтому звать только
   на сервере и на запрос: при сборке его нет. Production без него не запускается (startupSettings.ts),
   в dev и CI адрес — тот, на котором отвечает сам сервер (PORT задаёт Next) */
export default function siteUrl(path = "/") {
  const base = process.env.SITE_URL?.trim() || `http://localhost:${process.env.PORT || "8443"}`;
  return new URL(path, base).href;
}
