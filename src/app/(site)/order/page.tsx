import type {Metadata} from "next";
import Order from "@/components/Order/Order";
import PageLayout from "@/components/PageLayout/PageLayout";
import {getProduct} from "@/lib/content";
import "./order.css";

export const metadata: Metadata = {
    title: "Заказ · Кастомные чехлы",
};

/** ?product=id — покупка готового чехла с витрины /shop */
export default async function OrderPage({searchParams}: { searchParams: Promise<{ product?: string | string[] }> }) {
    const {product: productId} = await searchParams;
    const product = typeof productId === "string" ? await getProduct(productId) : undefined;
    return (
        <PageLayout>
            <div className="order-page">
                <Order product={product?.status === "available" ? product : undefined}/>
            </div>
        </PageLayout>
    );
}
