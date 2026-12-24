import type { Metadata } from "next";
import PageLayout from "@/components/PageLayout/PageLayout";
import { PAGE_SNIPPETS } from "@/lib/snippets";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  // Для страниц вне списка; у индексируемых — свои, из pageMetadata
  title: PAGE_SNIPPETS["/"].title,
  description: PAGE_SNIPPETS["/"].description,
  // Индексируются только страницы из списка (src/lib/indexablePages.ts): их открывает pageMetadata
  robots: { index: false },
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
