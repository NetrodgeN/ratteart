import type { Metadata } from "next";
import PageLayout from "@/components/PageLayout/PageLayout";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Кастомные чехлы",
  description:
    "Расписываю чехлы для телефонов вручную: по твоей идее, по эскизу или по макету из конструктора. Обсудим всё в Telegram.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ru"
      data-scroll-behavior="smooth"
      className={fontVariables}>
      <body>
        <PageLayout>{children}</PageLayout>
      </body>
    </html>
  );
}
