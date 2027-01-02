"use client";

import BottomSheet from "@/components/BottomSheet/BottomSheet";
import Icon from "@/components/Icon/Icon";
import ProductBuy from "@/components/ProductBuy/ProductBuy";
import type { Product } from "@/lib/content";
import "./ProductSheet.css";

/** Описание готового чехла в шторке. Только на телефоне: на широком экране оно видно в самой карточке.
    product остаётся и у закрытой шторки — иначе она опустела бы, пока уезжает вниз */
export default function ProductSheet({
  product,
  open,
  onClose,
}: {
  product: Product | null;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <div className="product-sheet">
      <BottomSheet
        open={open}
        title={product?.title ?? "Описание"}
        onClose={onClose}>
        {product && (
          <>
            <p className="product-sheet-model">
              <Icon name="phone" />
              {product.phoneModel}
            </p>
            <p className="product-sheet-text">{product.description}</p>
            <ProductBuy product={product} />
          </>
        )}
      </BottomSheet>
    </div>
  );
}
