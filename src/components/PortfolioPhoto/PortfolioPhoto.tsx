import Image from "next/image";
import type {PortfolioItem} from "@/lib/content";
import {asset} from "@/lib/asset";
import "./PortfolioPhoto.css";

/** Фото работы. Заполняет родителя целиком — размер и пропорции задаёт контейнер. */
export default function PortfolioPhoto({item, sizes, eager = false}: {
    item: PortfolioItem;
    sizes: string;
    eager?: boolean;
}) {
    return (
        <Image
            src={asset(item.src)}
            alt={item.title}
            fill
            sizes={sizes}
            loading={eager ? "eager" : "lazy"}
            className="portfolio-photo"
        />
    );
}
