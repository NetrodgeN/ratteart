import type { Level } from "@/lib/content";
import { formatPrice, isRealPrice } from "@/lib/formatPrice";
import "./LevelJump.css";

/** До 900px: карточки уровней стоят друг под другом, и цены всех трёх не видно сразу.
    Ряд «уровень · цена» отвечает на «сколько» на первом экране и ведёт к карточке.
    Подпись над рядом видна всем: без неё «3 000 ₽» читается как итоговая цена, а не роспись */
export default function LevelJump({ levels }: { levels: Level[] }) {
  return (
    <nav
      className="level-jump"
      aria-labelledby="level-jump-title">
      <p
        id="level-jump-title"
        className="level-jump-title">
        Цена росписи
      </p>
      <ul>
        {levels.map((level) => (
          <li key={level.id}>
            <a href={`#level-${level.id}`}>
              <span>{level.title}</span>
              <b>
                {isRealPrice(level.paintingPrice)
                  ? formatPrice(level.paintingPrice)
                  : "по договорённости"}
              </b>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
