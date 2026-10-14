import CaseArt from "@/components/CaseArt/CaseArt";
import SectionTitle from "@/components/SectionTitle/SectionTitle";
import "./Portfolio.css";

const works = [
    {title: "Лесной дух", type: "аниме", color: "mint", symbol: "✦"},
    {title: "Герой ночи", type: "игры", color: "coral", symbol: "★"},
    {title: "Магический кот", type: "комиксы", color: "lilac", symbol: "◆"},
];

export default function Portfolio() {
    return (
        <section className="portfolio section-block" id="portfolio">
            <SectionTitle>Портфолио</SectionTitle>
            <p className="section-intro">Три свежих артефакта из мастерской. Каждый существует в одном экземпляре.</p>
            <div className="portfolio-grid">
                {works.map((work, index) => (
                    <article className="work-card" key={work.title}>
                        <span className="work-index">0{index + 1}</span>
                        <CaseArt color={work.color} symbol={work.symbol}/>
                        <div className="work-caption">
                            <span>{work.type}</span>
                            <h3>{work.title}</h3>
                            <button aria-label={`Подробнее о работе ${work.title}`}>смотреть →</button>
                        </div>
                    </article>
                ))}
            </div>
        </section>
    );
}
