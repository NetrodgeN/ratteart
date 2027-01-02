import { Fragment } from "react";
import DifficultyScale from "@/components/DifficultyScale/DifficultyScale";
import LevelOrderLink from "@/components/LevelOrderLink/LevelOrderLink";
import LevelPrice from "@/components/LevelPrice/LevelPrice";
import LevelsSwitch from "@/components/LevelsSwitch/LevelsSwitch";
import SkeletonImage from "@/components/SkeletonImage/SkeletonImage";
import type { Level } from "@/lib/content";
import { asset } from "@/lib/asset";
import { POPULAR_LEVEL } from "@/lib/popularLevel";
import "./Levels.css";

/** Три уровня сложности — три работы на стене. Под каждой этикетка: название, шкала, цена,
    признаки и «Заказать» с этим уровнем. Отдельной таблицы цен нет: она повторяла бы этикетки.
    id="levels" — сюда ведут ссылки с главной и из заявки; id="level-*" — для aria-controls в LevelJump.
    До 900px видна одна карточка (LevelsSwitch) */
export default function Levels({ levels }: { levels: Level[] }) {
  return (
    // Без видимого заголовка: секция идёт сразу под «Прайс-листом», название — для скринридеров
    <section
      className="levels"
      id="levels"
      aria-label="Уровни сложности">
      <LevelsSwitch
        levels={levels}
        cards={levels.map((level) => (
          <Fragment key={level.id}>
            {/* Пример уровня — фото без рамки, кадр по форме чехла */}
            <div className="level-frame">
              <span className="level-photo">
                <SkeletonImage
                  src={asset(level.photo)}
                  alt={`Пример уровня «${level.title}»`}
                  sizes="(max-width: 680px) 100vw, (max-width: 900px) 50vw, 340px"
                  // Фото популярного уровня — самое крупное в первом экране цен (LCP): грузим сразу и раньше прочих.
                  // Не первого: до 900px видна только выбранная карточка, а по умолчанию это POPULAR_LEVEL
                  loading={level.id === POPULAR_LEVEL ? "eager" : "lazy"}
                  fetchPriority={level.id === POPULAR_LEVEL ? "high" : undefined}
                />
              </span>
            </div>
            <div className="level-label">
              <h3
                id={`level-${level.id}-title`}
                className="level-title">
                {level.title}
              </h3>
              <DifficultyScale
                value={level.difficulty}
                className="level-rating"
              />
            </div>
            <LevelPrice
              painting={level.paintingPrice}
              sketch={level.sketchPrice}
            />
            <div className="level-points">
              <p className="level-lead">{level.lead}</p>
              <ul>
                {level.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
            <div className="level-order">
              <LevelOrderLink
                level={level.id}
                title={level.title}
              />
            </div>
          </Fragment>
        ))}
      />
    </section>
  );
}
