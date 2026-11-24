import type { Metadata } from "next";
import Button from "@/components/Button/Button";
import Hero from "@/components/Hero/Hero";
import Icon from "@/components/Icon/Icon";
import PageLayout from "@/components/PageLayout/PageLayout";
import { fontVariables } from "./(site)/fonts";
import "./(site)/globals.css";
import "./global-not-found.css";

/* 404 для всего приложения: у сайта и админки разные корневые layout, поэтому обычный not-found здесь не работает */

export const metadata: Metadata = {
  title: "Страница не найдена · Кастомные чехлы",
};

export default function GlobalNotFound() {
  return (
    <html
      lang="ru"
      className={fontVariables}>
      <body>
        <PageLayout>
          <Hero
            title="Ой, 404"
            mascot="box"
            bubble="Я всё обыскала — тут пусто!">
            <p>Такой страницы нет. Возможно, ссылка устарела или в адресе опечатка.</p>
            <div className="not-found-actions">
              <Button
                color="yellow"
                href="/"
                iconStart={<Icon name="arrowLeft" />}>
                На главную
              </Button>
              <Button
                color="paper"
                href="/portfolio">
                Смотреть работы
              </Button>
            </div>
          </Hero>
        </PageLayout>
      </body>
    </html>
  );
}
