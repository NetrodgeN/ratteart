import type { Metadata } from "next";
import Button from "@/components/Button/Button";
import ConstructorLoader from "@/components/Constructor/ConstructorLoader";
import Icon from "@/components/Icon/Icon";
import PageLayout from "@/components/PageLayout/PageLayout";
import WallNote from "@/components/WallNote/WallNote";
import "./constructor.css";

export const metadata: Metadata = {
  title: "Конструктор · Кастомные чехлы",
};

export default function ConstructorPage() {
  return (
    <PageLayout>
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
    </PageLayout>
  );
}
