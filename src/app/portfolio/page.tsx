import type {Metadata} from "next";
import Button from "@/components/Button/Button";
import Footer from "@/components/Footer/Footer";
import Gallery from "@/components/Gallery/Gallery";
import Header from "@/components/Header/Header";
import Hero from "@/components/Hero/Hero";
import Icon from "@/components/Icon/Icon";
import MascotBanner from "@/components/MascotBanner/MascotBanner";
import {portfolio} from "@/data/portfolio";
import "./portfolio.css";

export const metadata: Metadata = {
    title: "Портфолио · Кастомные чехлы",
};

export default function PortfolioPage() {
    return (
        <main id="top">
            <Header/>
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
            <Footer/>
        </main>
    );
}
