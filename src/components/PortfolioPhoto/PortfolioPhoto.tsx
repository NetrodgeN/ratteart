import Image from "next/image";
import type { PortfolioItem } from "@/lib/content";
import { asset } from "@/lib/asset";
import "./PortfolioPhoto.css";

/** Фото работы. Заполняет родителя целиком — размер и пропорции задаёт контейнер.
    eager — грузить сразу (первый экран); priority — ещё и раньше остального: фото — самый крупный
    элемент экрана (LCP). priority — одному фото на страницу, иначе приоритет теряет смысл */
export default function PortfolioPhoto({
  item,
  sizes,
  eager = false,
  priority = false,
}: {
  item: PortfolioItem;
  sizes: string;
  eager?: boolean;
  priority?: boolean;
}) {
  return (
    <Image
      src={asset(item.src)}
      alt={item.title}
      fill
      sizes={sizes}
      loading={eager || priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      className="portfolio-photo"
    />
  );
}
