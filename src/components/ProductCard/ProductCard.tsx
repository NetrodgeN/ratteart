import Image from "next/image";
import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import { formatPrice, type Product, type ProductStatus } from "@/lib/content";
import { asset } from "@/lib/asset";
import "./ProductCard.css";

const statusLabels: Record<ProductStatus, string> = {
  available: "В наличии",
  reserved: "Забронирован",
  sold: "Продан",
};

/** Карточка готового чехла на витрине. «Купить» ведёт в форму заказа с этим чехлом */
export default function ProductCard({
  product,
  eager = false,
}: {
  product: Product;
  eager?: boolean;
}) {
  const available = product.status === "available";
  return (
    <article className={`product-card product-card--${product.status}`}>
      <div className="product-card-photo">
        <Image
          src={asset(product.src)}
          alt={product.title}
          fill
          sizes="(max-width: 680px) 50vw, 360px"
          loading={eager ? "eager" : "lazy"}
        />
        <span className="product-card-status">{statusLabels[product.status]}</span>
      </div>
      <div className="product-card-body">
        <h3>{product.title}</h3>
        <p className="product-card-model">
          <Icon name="phone" />
          {product.phoneModel}
        </p>
        {product.description && <p className="product-card-text">{product.description}</p>}
        <div className="product-card-buy">
          <b>{formatPrice(product.price)}</b>
          {available ? (
            <Button
              color="green"
              size="sm"
              href={`/order?product=${product.id}`}>
              Купить
            </Button>
          ) : (
            <Button
              color="paper"
              size="sm"
              disabled>
              {statusLabels[product.status]}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
