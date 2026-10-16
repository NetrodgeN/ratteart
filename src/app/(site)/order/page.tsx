import type {Metadata} from "next";
import Order from "@/components/Order/Order";
import PageLayout from "@/components/PageLayout/PageLayout";
import "./order.css";

export const metadata: Metadata = {
    title: "Заказ · Кастомные чехлы",
};

export default function OrderPage() {
    return (
        <PageLayout>
            <div className="order-page">
                <Order/>
            </div>
        </PageLayout>
    );
}
