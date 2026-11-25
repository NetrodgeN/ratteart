import Image from "next/image";
import Icon from "@/components/Icon/Icon";
import SectionTitle from "@/components/SectionTitle/SectionTitle";
import { asset } from "@/lib/asset";
import "./Services.css";

/** Две услуги: эскиз (дополнительно) и роспись чехла (основная) */
export default function Services() {
  return (
    <section
      className="services paper-panel titled-panel"
      aria-label="Наши услуги">
      <SectionTitle variant="navy">Наши услуги</SectionTitle>
      <div className="services-grid">
        <article className="service-card">
          {/* Иллюстрации эскиза пока нет — вместо неё листок с карандашом */}
          <div
            className="service-picture service-picture--sketch"
            aria-hidden="true">
            <Icon
              name="pencil"
              size={46}
            />
          </div>
          <div>
            <h3>
              Разработка эскиза{" "}
              <Icon
                name="sparkle"
                className="service-sparkle"
              />
            </h3>
            <span className="service-badge service-badge--extra">Дополнительная услуга</span>
            <p>
              Обсуждаем идею, создаём эскиз, согласовываем детали. Если у вас уже есть готовый
              референс — этот шаг можно пропустить.
            </p>
          </div>
        </article>
        <article className="service-card">
          <div className="service-picture">
            <Image
              src={asset("/portfolio/work-08.jpg")}
              alt="Расписанный чехол"
              fill
              sizes="110px"
            />
          </div>
          <div>
            <h3>
              Роспись чехла{" "}
              <Icon
                name="sparkle"
                className="service-sparkle"
              />
            </h3>
            <span className="service-badge service-badge--main">Основная услуга</span>
            <p>Переносим ваш эскиз или идею на чехол вручную с любовью и вниманием к деталям.</p>
          </div>
        </article>
      </div>
    </section>
  );
}
