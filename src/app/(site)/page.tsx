import Button from "@/components/Button/Button";
import Hero from "@/components/Hero/Hero";
import Icon from "@/components/Icon/Icon";
import MascotBanner from "@/components/MascotBanner/MascotBanner";
import PageLayout from "@/components/PageLayout/PageLayout";
import Portfolio from "@/components/Portfolio/Portfolio";
import QuestMenu from "@/components/QuestMenu/QuestMenu";
import Reviews from "@/components/Reviews/Reviews";
import {getPortfolio, getReviews} from "@/lib/content";

// Контент из админки читается из базы на каждый запрос — правки видны сразу (src/lib/content.ts)
export const dynamic = "force-dynamic";

export default async function Home() {
    const [portfolio, reviews] = await Promise.all([getPortfolio(), getReviews()]);
    return (
        <PageLayout end="backTop">
            <Hero title="Привет!" mascot="friendly" bubble="Создавай чехол своей мечты!">
                <p className="hero-lead">Я — твой проводник в мир уникальных чехлов!</p>
                <p>Выбирай, создавай, воплощай свои идеи вместе со мной!</p>
            </Hero>
            <QuestMenu/>
            <Portfolio items={portfolio}/>
            <Reviews reviews={reviews}/>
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
            {/* Форма заказа переехала на /order */}
            {/*<Order/>*/}
        </PageLayout>
    );
}
