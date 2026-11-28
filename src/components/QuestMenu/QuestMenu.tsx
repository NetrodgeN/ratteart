import Link from "next/link";
import Button, { type ButtonColor } from "@/components/Button/Button";
import Icon, { type IconName } from "@/components/Icon/Icon";
import SectionTitle from "@/components/SectionTitle/SectionTitle";
import type { PaintingPrice } from "@/lib/content";
import { formatPrice } from "@/lib/formatPrice";
import "./QuestMenu.css";

/** Три пути к чехлу — по намерениям покупателя (PRODUCT.md): своя идея, свой макет, готовый.
    Заголовок колонки — намерение, кнопка — действие. Колонки без своих рамок: панель уже рамка.
    Цвет только у кнопок, и не больше трёх в блоке (DESIGN.md §2): Лавка — paper, тише росписи на заказ */
const quests: {
  id: "idea" | "layout" | "ready";
  title: string;
  text: string;
  action: string;
  color: ButtonColor;
  icon: IconName;
  href: string;
}[] = [
  {
    id: "idea",
    title: "Своя идея",
    text: "Опиши персонажа или сюжет, можно приложить до трёх картинок",
    action: "Заказать роспись",
    color: "green",
    icon: "brush",
    href: "/order",
  },
  {
    id: "layout",
    title: "Свой макет",
    text: "Собери макет в конструкторе, а я нарисую его красками",
    action: "Конструктор",
    color: "blue",
    icon: "phone",
    href: "/constructor",
  },
  {
    id: "ready",
    title: "Готовый чехол",
    text: "Уже расписанные чехлы, можно забрать сразу",
    action: "Лавка",
    color: "paper",
    icon: "bag",
    href: "/shop",
  },
];

export default function QuestMenu({ prices }: { prices: PaintingPrice[] }) {
  return (
    <section
      className="quest-menu paper-panel titled-panel"
      aria-label="Как получить чехол">
      <SectionTitle>Как получить чехол</SectionTitle>
      <div className="quest-list">
        {quests.map((quest) => (
          <div
            className={`quest quest--${quest.id}`}
            key={quest.id}>
            <h3>
              <span
                className="quest-badge"
                aria-hidden="true">
                <Icon name={quest.icon} />
              </span>
              {quest.title}
            </h3>
            <p className="quest-text">{quest.text}</p>
            {quest.id === "idea" && prices.length > 0 && (
              <div className="quest-prices">
                <dl>
                  {prices.map((level) => (
                    <div key={level.id}>
                      <dt>{level.title}</dt>
                      <dd>{formatPrice(level.price)}</dd>
                    </div>
                  ))}
                </dl>
                <Link href="/prices">Что входит в уровни</Link>
              </div>
            )}
            <Button
              color={quest.color}
              fullWidth
              className="quest-button"
              href={quest.href}
              iconStart={<Icon name={quest.icon} />}>
              {quest.action}
            </Button>
          </div>
        ))}
      </div>
      <p className="quest-more">
        Сомневаешься? <Link href="/faq">Вопросы и ответы</Link>
      </p>
    </section>
  );
}
