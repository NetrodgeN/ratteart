/* Стартовые работы портфолио. Фото пока вырезаны из макета (низкое разрешение) — художник заменит их в админке */

export const portfolioSeed = [
  {
    key: "silver-swordsman",
    title: "Серебряный мечник",
    type: "аниме",
    likes: 42,
    file: "work-01.jpg",
  },
  { key: "blue-maiden", title: "Синяя дева", type: "аниме", likes: 37, file: "work-02.jpg" },
  { key: "sakura", title: "Сакура", type: "аниме", likes: 58, file: "work-03.jpg" },
  { key: "masked-ninja", title: "Ниндзя в маске", type: "игры", likes: 24, file: "work-04.jpg" },
  { key: "lilac-pandas", title: "Лиловая и панды", type: "аниме", likes: 31, file: "work-05.jpg" },
  { key: "scarlet-gaze", title: "Алый взгляд", type: "аниме", likes: 46, file: "work-06.jpg" },
  { key: "totoro", title: "Лесной дух", type: "аниме", likes: 64, file: "work-07.jpg" },
  { key: "hero-in-red", title: "Герой в красном", type: "игры", likes: 27, file: "work-08.jpg" },
  {
    key: "sky-princess",
    title: "Небесная принцесса",
    type: "аниме",
    likes: 19,
    file: "work-09.jpg",
  },
] as const;

/** work — key работы из portfolioSeed */
export const reviewsSeed = [
  {
    name: "Анна К.",
    score: 5,
    text: "Очень довольна результатом! Чехол получился даже лучше, чем я ожидала. Спасибо!",
    work: "blue-maiden",
  },
  {
    name: "Лера",
    score: 5,
    text: "Мой любимый персонаж теперь всегда со мной. Спасибо!",
    work: "sakura",
  },
  {
    name: "Саша",
    score: 5,
    text: "Очень бережная работа и приятное общение на каждом этапе.",
    work: "silver-swordsman",
  },
];
