import { formatPrice, isRealPrice, sketchNote } from "@/lib/formatPrice";
import "./LevelPrice.css";

/** Цена на этикетке уровня: крупно роспись, под ней — сколько выйдет с эскизом.
    0 или пусто в админке — «по договорённости» */
export default function LevelPrice({ painting, sketch }: { painting: number; sketch: number }) {
  const hasPainting = isRealPrice(painting);
  return (
    <div className="level-price">
      <p className="level-price-main">
        <span>Роспись</span>
        <b className={hasPainting ? undefined : "is-tbd"}>
          {hasPainting ? formatPrice(painting) : "по договорённости"}
        </b>
      </p>
      <p className="level-price-sketch">{sketchNote(painting, sketch)}</p>
    </div>
  );
}
