import Icon from "@/components/Icon/Icon";
import type { PriceExtra } from "@/lib/content";
import "./PriceExtras.css";

/** Последние слагаемые формулы — чехол и доставка. Их цена зависит от модели телефона и города
    клиента, заранее её не знает никто, поэтому только текст Сони из админки */
export default function PriceExtras({
  extras,
  total,
}: {
  extras: PriceExtra[];
  /** Итоговая строка под слагаемыми (формула цены): в той же колонке, что чехол и доставка */
  total?: React.ReactNode;
}) {
  return (
    <section
      className="price-extras"
      aria-labelledby="price-extras-title">
      <h2
        id="price-extras-title"
        className="price-extras-title">
        Чехол и&nbsp;доставка
      </h2>
      <dl>
        {extras.map((extra) => (
          <div key={extra.title}>
            <dt>
              <Icon
                name={extra.icon}
                size={22}
              />
              {extra.title}
            </dt>
            <dd>{extra.text}</dd>
          </div>
        ))}
      </dl>
      {total && <div className="price-extras-total">{total}</div>}
    </section>
  );
}
