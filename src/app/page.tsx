import BackTop from "@/components/BackTop/BackTop";
import Footer from "@/components/Footer/Footer";
import Header from "@/components/Header/Header";
import Hero from "@/components/Hero/Hero";
import Order from "@/components/Order/Order";
import Portfolio from "@/components/Portfolio/Portfolio";
import QuestMenu from "@/components/QuestMenu/QuestMenu";
import Reviews from "@/components/Reviews/Reviews";

export default function Home() {
    return (
        <main id="top">
            <Header/>
            <Hero/>
            <QuestMenu/>
            <Portfolio/>
            <Reviews/>
            <Order/>
            <BackTop/>
            <Footer/>
        </main>
    );
}
