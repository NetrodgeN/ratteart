import Link from "next/link";
import PortfolioPhoto from "@/components/PortfolioPhoto/PortfolioPhoto";
import SectionTitle from "@/components/SectionTitle/SectionTitle";
import type { PortfolioItem } from "@/lib/content";
import "./Portfolio.css";

/** Превью портфолио на главной: первые три работы, клик ведёт на страницу портфолио */
export default function Portfolio({ items }: { items: PortfolioItem[] }) {
  return (
    <section
      className="portfolio paper-panel titled-panel"
      id="portfolio">
      <SectionTitle sparkles>Портфолио</SectionTitle>
      <div className="portfolio-grid">
        {items.slice(0, 3).map((item) => (
          <Link
            className="portfolio-card"
            href="/portfolio"
            key={item.id}
            aria-label={`«${item.title}» — смотреть в портфолио`}>
            <PortfolioPhoto
              item={item}
              sizes="(max-width: 680px) 33vw, 300px"
            />
          </Link>
        ))}
      </div>
    </section>
  );
}
