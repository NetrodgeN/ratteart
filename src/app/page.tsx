import BackTop from "@/components/BackTop/BackTop";
import Button from "@/components/Button/Button";
import Header from "@/components/Header/Header";
import Hero from "@/components/Hero/Hero";
import Icon from "@/components/Icon/Icon";
import MascotBanner from "@/components/MascotBanner/MascotBanner";
import Portfolio from "@/components/Portfolio/Portfolio";
import QuestMenu from "@/components/QuestMenu/QuestMenu";
import Reviews from "@/components/Reviews/Reviews";

export default function Home() {
    return (
        <main id="top">
            <Header/>
            <Hero title="Привет!" mascot="friendly" bubble="Создавай чехол своей мечты!">
                <p className="hero-lead">Я — твой проводник в мир уникальных чехлов!</p>
                <p>Выбирай, создавай, воплощай свои идеи вместе со мной!</p>
            </Hero>
            <QuestMenu/>
            <Portfolio/>
            <Reviews/>
            <MascotBanner
                mascot="helper"
                note="Мы здесь, чтобы помочь!"
                action={
                    <Button color="yellow" href="/order" iconStart={<Icon name="mail"/>} iconEnd={<Icon name="arrowRight"/>}>
                        Написать нам
                    </Button>
                }
            >
                <p>
                    Не нашли ответ на свой вопрос? Напишите нам — мы всегда на связи!
                    Поможем с выбором, расскажем о процессе и подскажем, что лучше подойдёт именно вам.
                </p>
            </MascotBanner>
            <BackTop/>
            {/* Форма заказа переехала на /order */}
            {/*<Order/>*/}
        </main>
    );
}
