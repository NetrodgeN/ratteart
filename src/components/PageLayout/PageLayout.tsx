import BackTop from "@/components/BackTop/BackTop";
import Footer from "@/components/Footer/Footer";
import Header from "@/components/Header/Header";
import "./PageLayout.css";

/** Общая обёртка страницы: одна ширина для всех страниц, шапка и низ страницы.
    end — что показать внизу: логотип (footer), кнопку «наверх» (backTop) или ничего (none) */
export default function PageLayout({children, end = "footer", header = true}: {
    children: React.ReactNode;
    end?: "footer" | "backTop" | "none";
    header?: boolean;
}) {
    return (
        <main id="top" className="page-layout">
            {header && <Header/>}
            {children}
            {end === "footer" && <Footer/>}
            {end === "backTop" && <BackTop/>}
        </main>
    );
}
