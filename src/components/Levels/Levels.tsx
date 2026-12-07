import Image from "next/image";
import DifficultyScale from "@/components/DifficultyScale/DifficultyScale";
import LevelJump from "@/components/LevelJump/LevelJump";
import LevelOrderLink from "@/components/LevelOrderLink/LevelOrderLink";
import LevelPrice from "@/components/LevelPrice/LevelPrice";
import SectionTitle from "@/components/SectionTitle/SectionTitle";
import type { Level } from "@/lib/content";
import { asset } from "@/lib/asset";
import "./Levels.css";

/** Три уровня сложности — три работы на стене. Под каждой этикетка: название, шкала, цена,
    признаки и «Заказать» с этим уровнем. Отдельной таблицы цен нет: она повторяла бы этикетки.
    id="levels" и id="level-*" — сюда ведут ссылки с главной, из заявки и с LevelJump */
export default function Levels({ levels }: { levels: Level[] }) {
  return (
    <section
      className="levels titled-panel"
      id="levels"
      aria-labelledby="levels-title">
      {/* Без вводки: что определяет сложность, видно по признакам в карточках */}
      <SectionTitle id="levels-title">Уровни сложности</SectionTitle>
      <LevelJump levels={levels} />
      <div className="levels-grid">
        {levels.map((level) => (
          <article
            key={level.id}
            id={`level-${level.id}`}
            className={`level level--${level.id}`}
            aria-labelledby={`level-${level.id}-title`}>
            {/* Пример уровня — фото без рамки, кадр по форме чехла */}
            <div className="level-frame">
              <span className="level-photo">
                <Image
                  src={asset(level.photo)}
                  alt={`Пример уровня «${level.title}»`}
                  fill
                  sizes="(max-width: 600px) 100vw, (max-width: 900px) 50vw, 340px"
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
          </article>
        ))}
      </div>
    </section>
  );
}
