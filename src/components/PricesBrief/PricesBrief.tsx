import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import type { Level } from "@/lib/content";
import { formatPrice, isRealPrice, sketchNote } from "@/lib/formatPrice";
import { POPULAR_LEVEL } from "@/lib/popularLevel";
import "./PricesBrief.css";

/** Короткий прейскурант на главной: уровень, роспись и эскиз одной строкой, популярный уровень
    тёмный с ярлыком. Цены — из админки, как на /prices; подробности там же */
export default function PricesBrief({ levels }: { levels: Level[] }) {
  return (
    <div className="prices-brief">
      <ul className="prices-brief-list">
        {levels.map((level) => {
          const popular = level.id === POPULAR_LEVEL;
          return (
            <li
              key={level.id}
              className={popular ? "prices-brief-row is-popular on-ink" : "prices-brief-row"}>
              <span className="prices-brief-title">
                {level.title}
                {popular && <span className="prices-brief-tag">Популярный выбор</span>}
              </span>
              <b className="prices-brief-painting">
                {isRealPrice(level.paintingPrice)
                  ? formatPrice(level.paintingPrice)
                  : "по договорённости"}
              </b>
              <span className="prices-brief-sketch">{sketchNote(level.sketchPrice)}</span>
            </li>
          );
        })}
      </ul>
      <Button
        color="line"
        size="lg"
        href="/prices"
        iconEnd={<Icon name="arrowRight" />}>
        Подробнее о ценах
      </Button>
    </div>
  );
}
