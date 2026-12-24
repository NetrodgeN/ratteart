import Button from "@/components/Button/Button";
import Hero from "@/components/Hero/Hero";
import Icon from "@/components/Icon/Icon";
import ShopGrid from "@/components/ShopGrid/ShopGrid";
import WallNote from "@/components/WallNote/WallNote";
import { getProducts } from "@/lib/content";
import pageMetadata from "@/lib/pageMetadata";
import "./shop.css";

export const generateMetadata = () =>
  pageMetadata("/shop", {
    title: "Готовые чехлы · Кастомные чехлы",
    description:
      "Готовые чехлы, которые я уже расписала: не нужно ждать росписи. Выбирай и оставляй заявку.",
  });

// Контент из админки читается из базы на каждый запрос — правки видны сразу (src/lib/content.ts)
export const dynamic = "force-dynamic";

export default async function ShopPage() {
  const products = await getProducts();
  return (
    <>
      <Hero title="Готовые чехлы">
        <p>Уже расписанные чехлы ищут своих владельцев. Каждый — в единственном экземпляре!</p>
      </Hero>
      <section
        className="shop-page"
        aria-label="Готовые чехлы">
        {products.length > 0 ? (
          <ShopGrid products={products} />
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
    </>
  );
}
