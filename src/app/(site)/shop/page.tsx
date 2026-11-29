import type { Metadata } from "next";
import Button from "@/components/Button/Button";
import Hero from "@/components/Hero/Hero";
import Icon from "@/components/Icon/Icon";
import PageLayout from "@/components/PageLayout/PageLayout";
import ProductCard from "@/components/ProductCard/ProductCard";
import WallNote from "@/components/WallNote/WallNote";
import { getProducts } from "@/lib/content";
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
      <Hero title="Готовые чехлы">
        <p>Уже расписанные чехлы ищут своих владельцев. Каждый — в единственном экземпляре!</p>
      </Hero>
      <section
        className="shop-page"
        aria-label="Готовые чехлы">
        {products.length > 0 ? (
          <div className="shop-grid">
            {products.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                eager={index < 3}
              />
            ))}
          </div>
        ) : (
          <p className="shop-empty">
            Сейчас все готовые чехлы разобрали. Загляни позже или закажи свой — нарисую специально
            для тебя!
          </p>
        )}
      </section>
      <WallNote
        action={
          <Button
            href="/constructor"
            size="lg"
            iconStart={<Icon name="phone" />}>
            В конструктор
          </Button>
        }>
        <p>Не нашёл подходящий? Собери свой в конструкторе — я распишу его по твоей идее.</p>
      </WallNote>
    </PageLayout>
  );
}
