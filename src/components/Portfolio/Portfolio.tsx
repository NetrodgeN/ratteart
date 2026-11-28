import Link from "next/link";
import Button from "@/components/Button/Button";
import PortfolioPhoto from "@/components/PortfolioPhoto/PortfolioPhoto";
import SectionTitle from "@/components/SectionTitle/SectionTitle";
import type { PortfolioItem } from "@/lib/content";
import "./Portfolio.css";

/** Превью портфолио на главной: первые три работы с подписью-наклейкой, клик ведёт на страницу портфолио */
export default function Portfolio({ items }: { items: PortfolioItem[] }) {
  return (
    <section
      className="portfolio paper-panel titled-panel"
      id="portfolio">
      <SectionTitle sparkles>Портфолио</SectionTitle>
      {items.length === 0 ? (
        <p className="portfolio-empty">
          Первые работы скоро появятся здесь. А пока можно{" "}
          <Link href="/order">заказать роспись по своей идее</Link>
        </p>
      ) : (
        <>
          <div
            className="portfolio-grid"
            data-count={Math.min(items.length, 3)}>
            {items.slice(0, 3).map((item, index) => (
              <Link
                className="portfolio-card"
                href={`/portfolio?work=${item.id}`}
                key={item.id}
                aria-label={`«${item.title}» — смотреть в портфолио`}>
                <PortfolioPhoto
                  item={item}
                  eager={index === 0}
                  sizes={
                    index === 0
                      ? "(max-width: 680px) 100vw, 360px"
                      : "(max-width: 680px) 50vw, 360px"
                  }
                />
                <span
                  className="portfolio-card-label"
                  aria-hidden="true">
                  {item.title}
                  <small>{item.type}</small>
                </span>
              </Link>
            ))}
          </div>
          <div className="portfolio-more">
            <Button
              color="paper"
              href="/portfolio">
              Смотреть все работы
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
