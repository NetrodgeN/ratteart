import Button from "@/components/Button/Button";
import ConstructorLoader from "@/components/Constructor/ConstructorLoader";
import Icon from "@/components/Icon/Icon";
import WallNote from "@/components/WallNote/WallNote";
import pageMetadata from "@/lib/pageMetadata";
import "./constructor.css";

export const generateMetadata = () =>
  pageMetadata("/constructor", {
    title: "Конструктор · Кастомные чехлы",
    description:
      "Загрузи картинку и посмотри, как она ляжет на чехол твоего телефона. Готовый макет можно отправить мне вместе с заказом.",
  });

export default function ConstructorPage() {
  return (
    <>
      <ConstructorLoader />
      <WallNote
        action={
          <Button
            href="/order"
            size="lg"
            iconStart={<Icon name="mail" />}>
            Написать
          </Button>
        }>
        <p>Чем сложнее рисунок, тем дольше я его пишу. Есть вопросы&nbsp;— напиши мне, помогу.</p>
      </WallNote>
    </>
  );
}
