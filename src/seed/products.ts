/* Стартовые готовые чехлы для витрины /shop. Фото взяты из портфолио — художник заменит их в админке.
   photo — key работы из portfolioSeed */

export const productsSeed = [
  {
    title: "Лесной дух",
    phoneModel: "iPhone 15",
    price: 3500,
    status: "available",
    photo: "totoro",
    description: "Тёплый лесной сюжет акриловыми красками, покрыт защитным лаком.",
  },
  {
    title: "Сакура",
    phoneModel: "iPhone 13",
    price: 3200,
    status: "available",
    photo: "sakura",
    description: "Нежные розовые тона и цветущая ветка.",
  },
  {
    title: "Ниндзя в маске",
    phoneModel: "Samsung Galaxy S23",
    price: 3800,
    status: "reserved",
    photo: "masked-ninja",
    description: "Динамичный игровой персонаж на тёмном фоне.",
  },
  {
    title: "Небесная принцесса",
    phoneModel: "iPhone 14 Pro",
    price: 4200,
    status: "sold",
    photo: "sky-princess",
    description: "Сложная детальная роспись с золотыми акцентами.",
  },
] as const;
