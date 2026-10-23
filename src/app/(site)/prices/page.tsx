import type {Metadata} from "next";
import Button from "@/components/Button/Button";
import Hero from "@/components/Hero/Hero";
import Icon from "@/components/Icon/Icon";
import Levels from "@/components/Levels/Levels";
import MascotBanner from "@/components/MascotBanner/MascotBanner";
import PageLayout from "@/components/PageLayout/PageLayout";
import PriceTable from "@/components/PriceTable/PriceTable";
import Services from "@/components/Services/Services";
import {getPrices} from "@/lib/content";

export const metadata: Metadata = {
    title: "Цены · Кастомные чехлы",
};

// Контент из админки читается из базы на каждый запрос — правки видны сразу (src/lib/content.ts)
export const dynamic = "force-dynamic";

export default async function PricesPage() {
    const {levels, rows} = await getPrices();
    return (
        <PageLayout>
            <Hero title="Прайс-лист" mascot="coins"
                  bubble="Каждый чехол — это маленькая история, а цена — просто цифры в её начале!">
                <p>Честные цены, понятные условия и полный контроль на каждом этапе!</p>
            </Hero>
            <Services/>
            <Levels levels={levels}/>
            <PriceTable levels={levels} rows={rows}/>
            <MascotBanner
                mascot="running"
                inline
                action={
                    <Button color="yellow" href="/order" iconStart={<Icon name="brush"/>} iconEnd={<Icon name="arrowRight"/>}>
                        Перейти к заказу
                    </Button>
                }
            >
                <p>Уникальный дизайн, сделанный специально для тебя!</p>
                <p>Выбирай уровень сложности и создавай свой чехол!</p>
            </MascotBanner>
        </PageLayout>
    );
}
