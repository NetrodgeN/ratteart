"use client";

import Button from "@/components/Button/Button";
import { goals } from "@/lib/analyticsGoals";
import type { Product, ProductStatus } from "@/lib/content";
import { formatPrice } from "@/lib/formatPrice";
import "./ProductBuy.css";

const statusLabels: Record<ProductStatus, string> = {
  available: "В наличии",
  reserved: "Забронирован",
  sold: "Продан",
};

/** Цена готового чехла и «Купить» (ведёт в форму заказа), а если он уже не продаётся — его статус */
export default function ProductBuy({ product }: { product: Product }) {
  return (
    <div className="product-buy">
      <b>{formatPrice(product.price)}</b>
      {product.status === "available" ? (
        <Button
          size="sm"
          href={`/order?product=${product.id}`}
          onClick={goals.shopBuy}>
          Купить
        </Button>
      ) : (
        <span className="product-buy-status">{statusLabels[product.status]}</span>
      )}
    </div>
  );
}
