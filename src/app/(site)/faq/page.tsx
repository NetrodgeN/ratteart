import type { Metadata } from "next";
import Button from "@/components/Button/Button";
import FaqList from "@/components/FaqList/FaqList";
import Hero from "@/components/Hero/Hero";
import Icon from "@/components/Icon/Icon";
import PageLayout from "@/components/PageLayout/PageLayout";
import WallNote from "@/components/WallNote/WallNote";
import { TELEGRAM_USERNAME } from "@/lib/contacts";
import { getFaq } from "@/lib/content";

export const metadata: Metadata = {
  title: "Вопросы · Кастомные чехлы",
};

// Контент из админки читается из базы на каждый запрос — правки видны сразу (src/lib/content.ts)
export const dynamic = "force-dynamic";

export default async function FaqPage() {
  const faq = await getFaq();
  return (
    <PageLayout>
      <Hero title="Вопросы">
        <p>
          Собрала то, о чём спрашивают чаще всего: как заказать, сколько ждать, как ухаживать за
          чехлом.
        </p>
      </Hero>
      <FaqList topics={faq} />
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
    </PageLayout>
  );
}
