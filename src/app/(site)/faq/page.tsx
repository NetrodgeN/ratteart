import Button from "@/components/Button/Button";
import FaqList from "@/components/FaqList/FaqList";
import Hero from "@/components/Hero/Hero";
import Icon from "@/components/Icon/Icon";
import WallNote from "@/components/WallNote/WallNote";
import { TELEGRAM_USERNAME } from "@/lib/contacts";
import { getFaq } from "@/lib/content";
import pageMetadata from "@/lib/pageMetadata";

export const generateMetadata = () =>
  pageMetadata("/faq", {
    title: "Вопросы · Кастомные чехлы",
    description: "Ответы на частые вопросы о том, как я расписываю чехлы и как сделать заказ.",
  });

// Контент из админки читается из базы на каждый запрос — правки видны сразу (src/lib/content.ts)
export const dynamic = "force-dynamic";

export default async function FaqPage() {
  // Тему без вопросов не показываем: под её заголовком было бы пусто
  const faq = (await getFaq()).filter((topic) => topic.questions.length > 0);
  return (
    <>
      <Hero title="Вопросы">
        <p>
          {faq.length > 0
            ? "Собрала то, о чём спрашивают чаще всего: как заказать, сколько ждать, как ухаживать за чехлом."
            : "Ответы пока собираю."}
        </p>
      </Hero>
      {faq.length > 0 && <FaqList topics={faq} />}
      <WallNote
        action={
          <Button
            color="ink"
            size="lg"
            href={`https://t.me/${TELEGRAM_USERNAME}`}
            target="_blank"
            iconStart={<Icon name="send" />}>
            Написать в Telegram
          </Button>
        }>
        <p>Не нашёл свой вопрос? Напиши мне&nbsp;— отвечу и помогу с выбором.</p>
      </WallNote>
    </>
  );
}
