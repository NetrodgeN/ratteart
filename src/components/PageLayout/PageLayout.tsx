import AnalyticsConsent from "@/components/AnalyticsConsent/AnalyticsConsent";
import Footer from "@/components/Footer/Footer";
import Header from "@/components/Header/Header";
import "./PageLayout.css";

/** Общая обёртка сайта: одна ширина для всех страниц, шапка и подвал.
    Рендерится в (site)/layout.tsx — шапка и подвал не пересоздаются при переходах.
    Отдельно её вызывает только global-not-found.tsx: у него свой корневой layout */
export default function PageLayout({ children }: { children: React.ReactNode }) {
  /* Шапка и подвал — вне <main>: навигация не попадает в основную область для скринридера */
  return (
    <>
      <div
        id="top"
        className="page-layout">
        <Header />
        <main className="page-main">{children}</main>
        <Footer />
      </div>
      {/* Вне колонки страницы: плашка прилипает к низу окна на всей длине body */}
      <AnalyticsConsent />
    </>
  );
}
