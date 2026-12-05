import type { Level } from "@/lib/content";
import { formatPrice, isRealPrice } from "@/lib/formatPrice";
import "./LevelJump.css";

/** Только на телефоне: карточки уровней стоят друг под другом, и цены всех трёх
    не видно сразу. Ряд «уровень · цена» отвечает на «сколько» на первом экране и ведёт к карточке */
export default function LevelJump({ levels }: { levels: Level[] }) {
  return (
    <nav
      className="level-jump"
      aria-label="Цены росписи по уровням">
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
