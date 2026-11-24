import type { Metadata } from "next";
import Order from "@/components/Order/Order";
import PageLayout from "@/components/PageLayout/PageLayout";
import { getProduct } from "@/lib/content";
import "./order.css";

export const metadata: Metadata = {
  title: "Заказ · Кастомные чехлы",
};

/** ?product=id — покупка готового чехла с витрины /shop */
export default async function OrderPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string | string[] }>;
}) {
  const { product: productId } = await searchParams;
  const product = typeof productId === "string" ? await getProduct(productId) : undefined;
  const available = product?.status === "available";
  // taken — чехол на витрине, но забронирован или продан; missing — скрыт с витрины или такого id нет
  const productGone =
    typeof productId !== "string" || available ? undefined : product ? "taken" : "missing";
  return (
    <PageLayout>
      <div className="order-page">
        {/* Чехол по ссылке уже забронирован, продан или скрыт — говорим об этом, а не молча меняем покупку на свой дизайн */}
        <Order
          product={available ? product : undefined}
          productGone={productGone}
        />
      </div>
    </PageLayout>
  );
}
