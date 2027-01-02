import type { PortfolioItem } from "@/lib/content";
import { asset } from "@/lib/asset";
import SkeletonImage from "@/components/SkeletonImage/SkeletonImage";
import { type Crop, cropStyle } from "@/lib/crop";
import "./PortfolioPhoto.css";

/** Фото работы. Заполняет родителя целиком — размер и пропорции задаёт контейнер.
    eager — грузить сразу (первый экран); priority — ещё и раньше остального: фото — самый крупный
    элемент экрана (LCP). priority — одному фото на страницу, иначе приоритет теряет смысл */
export default function PortfolioPhoto({
  item,
  crop,
  sizes,
  eager = false,
  priority = false,
}: {
  item: PortfolioItem;
  /** Кадр из админки; без него фото обрезано по центру */
  crop?: Crop;
  sizes: string;
  eager?: boolean;
  priority?: boolean;
}) {
  return (
    <SkeletonImage
      src={asset(item.src)}
      alt={item.title}
      sizes={sizes}
      loading={eager || priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      className="portfolio-photo"
      style={crop && cropStyle(crop)}
    />
  );
}
