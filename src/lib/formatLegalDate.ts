/** «2026-12-24» → «24 декабря 2026 года», для даты под заголовком юридической страницы */
export const formatLegalDate = (date: string) =>
  new Date(date)
    .toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    })
    .replace(" г.", " года");
