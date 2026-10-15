import type {Metadata} from "next";
import Button from "@/components/Button/Button";
import Constructor from "@/components/Constructor/Constructor";
import Footer from "@/components/Footer/Footer";
import Header from "@/components/Header/Header";
import Hero from "@/components/Hero/Hero";
import Icon from "@/components/Icon/Icon";
import MascotBanner from "@/components/MascotBanner/MascotBanner";
import "./constructor.css";

export const metadata: Metadata = {
    title: "Конструктор · Кастомные чехлы",
};

export default function ConstructorPage() {
    return (
        <main id="top" className="constructor-page">
            <Header/>
            <Hero title="Конструктор чехла" mascot="friendly" bubble="Настрой всё под себя! Это просто!">
                <p>Загрузи свою картинку, размести её на чехле и посмотри, как будет выглядеть!</p>
            </Hero>
            <Constructor/>
            <MascotBanner
                mascot="helper"
                inline
                action={<Button color="yellow" href="/order" iconStart={<Icon name="mail"/>}>Написать</Button>}
            >
                <p className="constructor-tip-title">Полезно знать!</p>
                <p>
                    Чем выше сложность рисунка, тем больше времени требуется на его создание.
                    Если у тебя есть вопросы — напиши нам, мы с радостью поможем!
                </p>
            </MascotBanner>
            <Footer/>
        </main>
    );
}
