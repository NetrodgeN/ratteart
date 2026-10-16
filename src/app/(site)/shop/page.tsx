import type {Metadata} from "next";
import Button from "@/components/Button/Button";
import Hero from "@/components/Hero/Hero";
import Icon from "@/components/Icon/Icon";
import MascotBanner from "@/components/MascotBanner/MascotBanner";
import PageLayout from "@/components/PageLayout/PageLayout";
import ProductCard from "@/components/ProductCard/ProductCard";
import {getProducts} from "@/lib/content";
import "./shop.css";

export const metadata: Metadata = {
    title: "Готовые чехлы · Кастомные чехлы",
};

// Контент из админки читается из базы на каждый запрос — правки видны сразу (src/lib/content.ts)
export const dynamic = "force-dynamic";

export default async function ShopPage() {
    const products = await getProducts();
    return (
        <PageLayout>
            <Hero title="Готовые чехлы" mascot="curious" bubble="Может, твой уже ждёт тебя?">
                <p>Уже расписанные чехлы ищут своих владельцев. Каждый — в единственном экземпляре!</p>
            </Hero>
            <section className="shop-page" aria-label="Готовые чехлы">
                {products.length > 0 ? (
                    <div className="shop-grid">
                        {products.map((product, index) => (
                            <ProductCard key={product.id} product={product} eager={index < 3}/>
                        ))}
                    </div>
                ) : (
                    <p className="shop-empty paper-panel">
                        Сейчас все готовые чехлы разобрали. Загляни позже или закажи свой — нарисую специально для тебя!
                    </p>
                )}
            </section>
            <MascotBanner
                mascot="purposeful"
                inline
                action={
                    <Button color="yellow" href="/constructor" iconStart={<Icon name="gear"/>} iconEnd={<Icon name="arrowRight"/>}>
                        В конструктор
                    </Button>
                }
            >
                <p>Не нашёл подходящий? Собери свой чехол в конструкторе — я распишу его по твоей идее!</p>
            </MascotBanner>
        </PageLayout>
    );
}
