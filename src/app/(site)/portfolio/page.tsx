import type {Metadata} from "next";
import Button from "@/components/Button/Button";
import Gallery from "@/components/Gallery/Gallery";
import Hero from "@/components/Hero/Hero";
import Icon from "@/components/Icon/Icon";
import MascotBanner from "@/components/MascotBanner/MascotBanner";
import PageLayout from "@/components/PageLayout/PageLayout";
import {getPortfolio} from "@/lib/content";
import "./portfolio.css";

export const metadata: Metadata = {
    title: "Портфолио · Кастомные чехлы",
};

// Контент из админки читается из базы на каждый запрос — правки видны сразу (src/lib/content.ts)
export const dynamic = "force-dynamic";

export default async function PortfolioPage() {
    const portfolio = await getPortfolio();
    return (
        <PageLayout>
            <Hero title="Портфолио" mascot="curious" bubble="Каждая работа — это маленькая история!">
                <p>
                    Здесь собраны все работы, которые я нарисовал.
                    Выбери своего героя или вдохновись для заказа!
                </p>
            </Hero>
            <section className="portfolio-page" aria-label="Работы">
                <Gallery items={portfolio}/>
            </section>
            <MascotBanner
                mascot="purposeful"
                inline
                action={
                    <Button color="yellow" href="/order" iconEnd={<Icon name="arrowRight"/>}>Сделать заказ</Button>
                }
            >
                <p>Наши работы — это не просто изображения, а уникальные истории, созданные специально для тебя!</p>
            </MascotBanner>
        </PageLayout>
    );
}
