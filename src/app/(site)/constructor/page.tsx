import type {Metadata} from "next";
import Button from "@/components/Button/Button";
import ConstructorLoader from "@/components/Constructor/ConstructorLoader";
import Icon from "@/components/Icon/Icon";
import MascotBanner from "@/components/MascotBanner/MascotBanner";
import PageLayout from "@/components/PageLayout/PageLayout";
import "./constructor.css";

export const metadata: Metadata = {
    title: "Конструктор · Кастомные чехлы",
};

export default function ConstructorPage() {
    return (
        <PageLayout>
            <ConstructorLoader/>
            <MascotBanner
                mascot="oops"
                inline
                action={<Button color="yellow" href="/order" iconStart={<Icon name="mail"/>}>Написать</Button>}
            >
                <p className="constructor-tip-title">Полезно знать!</p>
                <p>
                    Чем выше сложность рисунка, тем больше времени требуется на его создание.
                    Если у тебя есть вопросы — напиши мне, я с радостью помогу!
                </p>
            </MascotBanner>
        </PageLayout>
    );
}
