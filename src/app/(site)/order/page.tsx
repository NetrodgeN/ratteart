import Order from "@/components/Order/Order";
import { getLevelOptions, getProduct } from "@/lib/content";
import pageMetadata from "@/lib/pageMetadata";
import "./order.css";

export const generateMetadata = () =>
  pageMetadata("/order", {
    title: "Заказ · Кастомные чехлы",
    description:
      "Заявка на роспись чехла: расскажи идею, приложи картинки-референсы или макет из конструктора.",
  });

/** ?product=id — покупка готового чехла с витрины /shop */
export default async function OrderPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string | string[] }>;
}) {
  const { product: productId } = await searchParams;
  const [product, levels] = await Promise.all([
    typeof productId === "string" ? getProduct(productId) : undefined,
    getLevelOptions(),
  ]);
  const available = product?.status === "available";
  // taken — чехол на витрине, но забронирован или продан; missing — скрыт с витрины или такого id нет
  const productGone =
    typeof productId !== "string" || available ? undefined : product ? "taken" : "missing";
  return (
    <>
      <div className="order-page">
        {/* Чехол по ссылке уже забронирован, продан или скрыт — говорим об этом, а не молча меняем покупку на свой дизайн */}
        <Order
          product={available ? product : undefined}
          productGone={productGone}
          levels={levels}
        />
      </div>
    </>
  );
}
