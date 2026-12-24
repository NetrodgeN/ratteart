import Image from "next/image";
import { asset } from "@/lib/asset";
import "./Mascot.css";

/* Мышка-Художница — позы в PNG с прозрачным фоном */
const poses = {
  /** Голова в круге — аватар */
  avatar: { src: "/mascot/avatar.png", width: 197, height: 195 },
  /** С кисточкой и палитрой: приветствует */
  painter: { src: "/mascot/painter.png", width: 207, height: 213 },
  /** Бежит с коробкой */
  running: { src: "/mascot/running.png", width: 243, height: 218 },
  /** За прилавком «Готовых чехлов» */
  shop: { src: "/mascot/shop.png", width: 248, height: 234 },
  /** Летит на ракете */
  rocket: { src: "/mascot/rocket.png", width: 228, height: 268 },
  /** Лежит на книгах, сердечко */
  love: { src: "/mascot/love.png", width: 209, height: 211 },
  /** В тёмных очках */
  cool: { src: "/mascot/cool.png", width: 226, height: 218 },
  /** Читает книгу */
  reading: { src: "/mascot/reading.png", width: 226, height: 192 },
  /** Спит на подушке */
  sleeping: { src: "/mascot/sleeping.png", width: 268, height: 163 },
  /** Спиной, с телефоном */
  phone: { src: "/mascot/phone.png", width: 214, height: 201 },
  /** Выглядывает из коробки */
  box: { src: "/mascot/box.png", width: 213, height: 181 },
  /** Опрокинула краску */
  oops: { src: "/mascot/oops.png", width: 231, height: 184 },
  /** С большой кистью */
  brush: { src: "/mascot/brush.png", width: 252, height: 202 },
  /** С монетками и мешком */
  coins: { src: "/mascot/coins.png", width: 222, height: 198 },
  /** Выглядывает из-за книг */
  peek: { src: "/mascot/peek.png", width: 195, height: 221 },
  /** За ноутбуком */
  laptop: { src: "/mascot/laptop.png", width: 191, height: 181 },
  /** Обнимает звёздочку */
  star: { src: "/mascot/star.png", width: 261, height: 189 },
};

export type MascotPose = keyof typeof poses;

export default function Mascot({
  pose,
  className,
  preload = false,
  alt = "",
}: {
  pose: MascotPose;
  className?: string;
  preload?: boolean;
  /** Маскот почти всегда украшение рядом с текстом — по умолчанию alt пустой, скринридер его пропускает.
      Задать, только если картинка сама что-то сообщает */
  alt?: string;
}) {
  const { src, width, height } = poses[pose];
  return (
    <Image
      src={asset(src)}
      width={width}
      height={height}
      alt={alt}
      preload={preload}
      className={["mascot", className].filter(Boolean).join(" ")}
    />
  );
}
