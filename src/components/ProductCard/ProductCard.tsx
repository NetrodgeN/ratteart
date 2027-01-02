"use client";

import Icon from "@/components/Icon/Icon";
import ProductBuy from "@/components/ProductBuy/ProductBuy";
import SkeletonImage from "@/components/SkeletonImage/SkeletonImage";
import { asset } from "@/lib/asset";
import type { Product } from "@/lib/content";
import { coverScale } from "@/lib/mosaic";
import "./ProductCard.css";

/** Рамка вдвое выше своей ширины, и фото заполняет её по высоте (object-fit: cover): бока обрезаны, а само фото
    шире рамки. По ширине рамки Next выбрал бы файл мельче нужного, и фото растягивалось бы */
function photoSizes(ratio: number) {
  const scale = coverScale(ratio, 1 / 2);
  return `(max-width: 900px) ${Math.round(50 * scale)}vw, ${Math.round(340 * scale)}px`;
}

/** Карточка готового чехла на витрине. «Купить» ведёт в форму заказа с этим чехлом,
    клик по фото открывает предпросмотр (onPreview). На телефоне вместо описания — кнопка,
    которая его открывает (onDescription) */
export default function ProductCard({
  product,
  eager = false,
  onPreview,
  onDescription,
}: {
  product: Product;
  eager?: boolean;
  onPreview?: () => void;
  onDescription: () => void;
}) {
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
        {product.description && (
          <>
            <p className="product-card-text">{product.description}</p>
            <button
              type="button"
              className="product-card-more"
              aria-label={`Описание чехла «${product.title}»`}
              onClick={onDescription}>
              Описание
            </button>
          </>
        )}
        <ProductBuy product={product} />
      </div>
    </article>
  );
}
