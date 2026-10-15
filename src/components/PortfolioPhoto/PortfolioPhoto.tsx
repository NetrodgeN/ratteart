import Image from "next/image";
import CaseArt from "@/components/CaseArt/CaseArt";
import type {PortfolioItem} from "@/data/portfolio";
import {asset} from "@/lib/asset";
import "./PortfolioPhoto.css";

/** Фото работы. Заполняет родителя целиком — размер и пропорции задаёт контейнер. */
export default function PortfolioPhoto({item, sizes, eager = false}: {
    item: PortfolioItem;
    sizes: string;
    eager?: boolean;
}) {
    if (item.src) {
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

    return (
        <div className="portfolio-photo portfolio-photo-placeholder" style={{background: item.bg}} role="img"
             aria-label={item.title}>
            <CaseArt color={item.color} symbol={item.symbol}/>
        </div>
    );
}
