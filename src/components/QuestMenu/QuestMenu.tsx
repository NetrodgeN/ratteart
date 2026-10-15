import Link from "next/link";
import Button, {type ButtonColor} from "@/components/Button/Button";
import Icon, {type IconName} from "@/components/Icon/Icon";
import "./QuestMenu.css";

/** Без href — раздел ещё не готов, кнопка пока ничего не делает */
const quests: { label: string; text: string; color: ButtonColor; icon: IconName; href?: string }[] = [
    {label: "Новый заказ", text: "Заполните форму для оформления заказа", color: "green", icon: "gamepad", href: "/order"},
    {label: "Обучение", text: "Ознакомьтесь с этапами: от эскиза до готовой работы", color: "yellow", icon: "book"},
    {label: "Цены", text: "Прайс-лист и руководство по ценообразованию", color: "pink", icon: "tag"},
    {label: "Конструктор", text: "Инструмент, который поможет визуализировать твою задумку", color: "blue", icon: "gear", href: "/constructor"},
    {label: "Купить готовые", text: "Уже расписанные чехлы ищут своих владельцев", color: "purple", icon: "sparkle", href: "/portfolio"},
];

export default function QuestMenu() {
    return (
        <section className="quest-menu" aria-label="Основные разделы">
            {quests.map((item) => (
                <div className="quest-row" key={item.label}>
                    <Button color={item.color} size="lg" fullWidth className="quest-button" href={item.href}
                            iconStart={<Icon name={item.icon}/>}>
                        {item.label}
                    </Button>
                    <i className="connector"/>
                    {item.href
                        ? <Link className="quest-note" href={item.href}>{item.text}</Link>
                        : <p className="quest-note">{item.text}</p>}
                </div>
            ))}
        </section>
    );
}
