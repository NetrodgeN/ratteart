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
      className="levels paper-panel titled-panel"
      aria-label="Уровни сложности">
      <div className="levels-head">
        <SectionTitle variant="navy">Уровни сложности</SectionTitle>
        <p>Сложность определяется по детализации, цветам, позе и общему количеству элементов.</p>
      </div>
      <div className="levels-grid">
        {levels.map((level) => (
          <article
            key={level.id}
            className={`level level--${level.id}`}>
            <h3 className="level-title">
              <span className="level-stars">
                {Array.from({ length: level.stars }, (_, index) => (
                  <Icon
                    key={index}
                    name="star"
                  />
                ))}
              </span>
              <span>
                {level.title}
                <small>({level.label})</small>
              </span>
            </h3>
            <div className="level-body">
              <div className="level-photo">
                <Image
                  src={asset(level.photo)}
                  alt={`Пример уровня «${level.title}»`}
                  fill
                  sizes="90px"
                />
              </div>
              <div className="level-text">
                <p>{level.lead}</p>
                <ul>
                  {level.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>
            </div>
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
          </article>
        ))}
      </div>
    </section>
  );
}
