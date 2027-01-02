"use client";

import { useCallback, useState } from "react";
import Button from "@/components/Button/Button";
import { useLightbox } from "@/components/Lightbox/useLightbox";
import ProductCard from "@/components/ProductCard/ProductCard";
import ProductSheet from "@/components/ProductSheet/ProductSheet";
import { goals } from "@/lib/analyticsGoals";
import type { Product } from "@/lib/content";
import { formatPrice } from "@/lib/formatPrice";
import "./ShopGrid.css";

/** Витрина готовых чехлов. Клик по фото открывает предпросмотр только этого чехла: каждый в одном
    экземпляре, листание увело бы покупателя к другому товару */
export default function ShopGrid({ products }: { products: Product[] }) {
  const [previewed, setPreviewed] = useState<Product | null>(null);
  const [described, setDescribed] = useState<Product | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const closeSheet = useCallback(() => setSheetOpen(false), []);
  const { open, lightbox } = useLightbox(previewed ? [previewed] : [], {
    caption: (product) => `${product.phoneModel} · ${formatPrice(product.price)}`,
    actions: (product) =>
      product.status === "available" && (
        <Button
          color="ink"
          size="sm"
          className="lightbox-own-short"
          href={`/order?product=${product.id}`}
          onClick={goals.shopBuy}>
          Купить
        </Button>
      ),
  });

  return (
    <>
      <div className="shop-grid">
        {products.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            eager={index < 3}
            onPreview={() => {
              closeSheet();
              setPreviewed(product);
              open(0);
            }}
            onDescription={() => {
              setDescribed(product);
              setSheetOpen(true);
            }}
          />
        ))}
      </div>
      {lightbox}
      <ProductSheet
        product={described}
        open={sheetOpen}
        onClose={closeSheet}
      />
    </>
  );
}
