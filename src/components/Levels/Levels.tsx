import Image from "next/image";
import Icon from "@/components/Icon/Icon";
import SectionTitle from "@/components/SectionTitle/SectionTitle";
import type { Level } from "@/lib/content";
import { asset } from "@/lib/asset";
import "./Levels.css";

/** Три уровня сложности рисунка с примерами работ */
export default function Levels({ levels }: { levels: Level[] }) {
  return (
    <section
      className="levels titled-panel"
      aria-label="Уровни сложности">
      <div className="levels-head">
        <SectionTitle>Уровни сложности</SectionTitle>
        <p>Сложность определяется по детализации, цветам, позе и общему количеству элементов.</p>
      </div>
      <div className="levels-grid">
        {levels.map((level) => (
          <article
            key={level.id}
            className={`level level--${level.id}`}>
            {/* Пример уровня — работа в паспарту */}
            <div className="level-frame">
              <span className="level-photo">
                <Image
                  src={asset(level.photo)}
                  alt={`Пример уровня «${level.title}»`}
                  fill
                  sizes="(max-width: 900px) 100vw, 320px"
                />
              </span>
            </div>
            <div className="level-label">
              <h3 className="level-title">
                {level.title}
                <small>{level.label}</small>
              </h3>
              <div
                className="level-rating"
                role="img"
                aria-label={`Сложность: ${level.stars} из 3`}>
                {[1, 2, 3].map((star) => (
                  <Icon
                    key={star}
                    name="star"
                    className={star <= level.stars ? "is-on" : undefined}
                  />
                ))}
              </div>
            </div>
            <p className="level-lead">{level.lead}</p>
            <ul>
              {level.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
