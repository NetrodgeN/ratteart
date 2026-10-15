import type {Metadata} from "next";
import Footer from "@/components/Footer/Footer";
import Header from "@/components/Header/Header";
import Order from "@/components/Order/Order";
import "./order.css";

export const metadata: Metadata = {
    title: "Заказ · Кастомные чехлы",
};

export default function OrderPage() {
    return (
        <main id="top">
            <Header/>
            <div className="order-page">
                <Order/>
            </div>
            <Footer/>
        </main>
    );
}
