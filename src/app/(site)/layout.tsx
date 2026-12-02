import type { Metadata } from "next";
import PageLayout from "@/components/PageLayout/PageLayout";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Кастомные чехлы",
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
