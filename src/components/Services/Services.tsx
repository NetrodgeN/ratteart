import Image from "next/image";
import SectionTitle from "@/components/SectionTitle/SectionTitle";
import { asset } from "@/lib/asset";
import "./Services.css";

/** Две услуги колонками под линией: роспись (основная) и эскиз (по желанию) */
export default function Services() {
  return (
    <section
      className="services titled-panel"
      aria-label="Услуги">
      <SectionTitle>Услуги</SectionTitle>
      <div className="services-grid">
        <article className="service">
          <div className="service-frame">
            <span className="service-photo">
              <Image
                src={asset("/portfolio/work-08.jpg")}
                alt="Расписанный чехол"
                fill
                sizes="120px"
              />
            </span>
          </div>
          <div>
            <h3>Роспись чехла</h3>
            <p className="service-kind">Основная услуга</p>
            <p>Переношу твой эскиз или идею на чехол вручную красками, с вниманием к деталям.</p>
          </div>
        </article>
        <article className="service">
          <div>
            <h3>Разработка эскиза</h3>
            <p className="service-kind">По желанию</p>
            <p>
              Обсуждаем идею, я рисую эскиз и согласую его с тобой. Если у тебя уже есть готовый
              референс — этот шаг можно пропустить.
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
