import Icon, { type IconName } from "@/components/Icon/Icon";
import SectionTitle from "@/components/SectionTitle/SectionTitle";
import "./OrderSteps.css";

/** Как проходит роспись на заказ — те же этапы, что статусы заказа в админке (src/collections/Orders.ts).
    Только про роспись: готовый чехол из Лавки эскиза и росписи не ждёт, поэтому в заголовке «роспись».
    Номера здесь уместны: это последовательность (DESIGN.md §1) */
const steps: { title: string; text: string; icon: IconName }[] = [
  {
    title: "Обсуждаем",
    text: "Оставляешь заявку на сайте, а детали обсуждаем в Telegram",
    icon: "send",
  },
  { title: "Эскиз", text: "По желанию рисую эскиз и согласую его с тобой", icon: "pencil" },
  { title: "Роспись", text: "Расписываю чехол красками вручную", icon: "brush" },
  { title: "Отправка", text: "Упаковываю готовый чехол и отправляю тебе", icon: "truck" },
];

export default function OrderSteps() {
  return (
    <section
      className="order-steps paper-panel titled-panel"
      id="how">
      <SectionTitle>Как проходит роспись</SectionTitle>
      <ol className="order-steps-list">
        {steps.map((step, index) => (
          <li
            className="order-step"
            key={step.title}>
            <span
              className="order-step-badge"
              aria-hidden="true">
              {index + 1}
            </span>
            <h3>
              <Icon
                name={step.icon}
                className="order-step-icon"
              />
              {step.title}
            </h3>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
      <p className="order-steps-promise">
        Каждый этап согласуем с тобой в Telegram — без сюрпризов
      </p>
    </section>
  );
}
