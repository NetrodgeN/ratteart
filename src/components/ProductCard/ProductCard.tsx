"use client";

import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import SkeletonImage from "@/components/SkeletonImage/SkeletonImage";
import { goals } from "@/lib/analyticsGoals";
import { asset } from "@/lib/asset";
import type { Product, ProductStatus } from "@/lib/content";
import { formatPrice } from "@/lib/formatPrice";
import { coverScale } from "@/lib/mosaic";
import "./ProductCard.css";

const statusLabels: Record<ProductStatus, string> = {
  available: "В наличии",
  reserved: "Забронирован",
  sold: "Продан",
};

/** Рамка вдвое выше своей ширины, и фото заполняет её по высоте (object-fit: cover): бока обрезаны, а само фото
    шире рамки. По ширине рамки Next выбрал бы файл мельче нужного, и фото растягивалось бы */
function photoSizes(ratio: number) {
  const scale = coverScale(ratio, 1 / 2);
  return `(max-width: 900px) ${Math.round(50 * scale)}vw, ${Math.round(340 * scale)}px`;
}

/** Карточка готового чехла на витрине. «Купить» ведёт в форму заказа с этим чехлом,
    клик по фото открывает предпросмотр (onPreview) */
export default function ProductCard({
  product,
  eager = false,
  onPreview,
}: {
  product: Product;
  eager?: boolean;
  onPreview?: () => void;
}) {
  const available = product.status === "available";
  return (
    <article className={`product-card product-card--${product.status}`}>
      {/* Паспарту с фото */}
      <div className="product-card-frame">
        <button
          type="button"
          className="product-card-photo"
          aria-label={`Рассмотреть «${product.title}»`}
          disabled={!onPreview}
          onClick={onPreview}>
          <SkeletonImage
            src={asset(product.src)}
            alt={product.title}
            sizes={photoSizes(product.ratio)}
            loading={eager ? "eager" : "lazy"}
          />
        </button>
      </div>
      {/* Этикетка-ценник: название, модель, описание, цена и статус */}
      <div className="product-card-body">
        <h2>{product.title}</h2>
        <p className="product-card-model">
          <Icon name="phone" />
          {product.phoneModel}
        </p>
        {product.description && <p className="product-card-text">{product.description}</p>}
        <div className="product-card-buy">
          <b>{formatPrice(product.price)}</b>
          {available ? (
            <Button
              size="sm"
              href={`/order?product=${product.id}`}
              onClick={goals.shopBuy}>
              Купить
            </Button>
          ) : (
            <span className="product-card-status">{statusLabels[product.status]}</span>
          )}
        </div>
      </div>
    </article>
  );
}
