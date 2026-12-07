"use client";

import Button from "@/components/Button/Button";
import { useLightbox } from "@/components/Lightbox/useLightbox";
import ProductCard from "@/components/ProductCard/ProductCard";
import type { Product } from "@/lib/content";
import { formatPrice } from "@/lib/formatPrice";
import "./ShopGrid.css";

/** Витрина готовых чехлов. Клик по фото открывает предпросмотр, в нём листаются все чехлы витрины */
export default function ShopGrid({ products }: { products: Product[] }) {
  const { open, lightbox } = useLightbox(products, {
    caption: (product) => `${product.phoneModel} · ${formatPrice(product.price)}`,
    actions: (product) =>
      product.status === "available" && (
        <Button
          color="ink"
          size="sm"
          className="lightbox-own-short"
          href={`/order?product=${product.id}`}>
          Купить
        </Button>
      ),
  });

  return (
    <div className="shop-grid">
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          eager={index < 3}
          onPreview={() => open(index)}
        />
      ))}
      {lightbox}
    </div>
  );
}
