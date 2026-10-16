"use client";

import Image from "next/image";
import Link from "next/link";
import {startTransition, useActionState, useEffect, useRef, useState} from "react";
import {type OrderState, submitOrder} from "@/app/(site)/order/actions";
import Button from "@/components/Button/Button";
import CaseCanvas, {exportCasePng} from "@/components/CaseCanvas/CaseCanvas";
import {asset} from "@/lib/asset";
import {type CaseDesign, clearOrderDesign, loadOrderDesign} from "@/lib/caseDesign";
import type {Product} from "@/lib/content";
import {formatPrice} from "@/lib/formatPrice";
import "./Order.css";

/** Добавляет к форме макет: JSON без картинок, сами картинки файлами и PNG-превью */
async function appendDesign(formData: FormData, design: CaseDesign, svg: SVGSVGElement | null) {
    const sources = [...new Set(design.layers.map((layer) => layer.src))];
    for (const [index, src] of sources.entries()) {
        const blob = await (await fetch(src)).blob();
        // Расширение обязательно: без него Payload склеивает имя при совпадениях («source-2.source-1»)
        const extension = blob.type.split("/")[1]?.replace("jpeg", "jpg").replace(/\+.*/, "") || "png";
        formData.append("sources", new File([blob], `source-${index + 1}.${extension}`, {type: blob.type}));
    }
    const layers = design.layers.map(({src, ...layer}) => ({...layer, src: `source:${sources.indexOf(src)}`}));
    formData.set("design", JSON.stringify({...design, layers}));
    if (svg) {
        formData.set("preview", new File([await exportCasePng(svg, design)], "preview.png", {type: "image/png"}));
    }
}

const initialState: OrderState = {status: "idle"};

/** product — готовый чехол с витрины: тогда заявка — покупка именно его, макет из конструктора не прикладываем */
export default function Order({product}: { product?: Product }) {
    // Макет из конструктора («Добавить в заказ»)
    const [design, setDesign] = useState<CaseDesign | null>(null);
    const svgRef = useRef<SVGSVGElement>(null);

    useEffect(() => {
        if (!product) setDesign(loadOrderDesign());
    }, [product]);

    const [state, formAction, pending] = useActionState(async (prev: OrderState, formData: FormData) => {
        if (design) {
            try {
                await appendDesign(formData, design, svgRef.current);
            } catch {
                return {status: "error", message: "Не удалось подготовить макет. Уберите его из заказа и попробуйте снова."} as const;
            }
        }
        return submitOrder(prev, formData);
    }, initialState);

    const sent = state.status === "success";

    // Заявка ушла — макет в браузере больше не нужен
    useEffect(() => {
        if (!sent) return;
        clearOrderDesign();
        setDesign(null);
    }, [sent]);

    return (
        <section className="order paper-panel" id="order">
            <div>
                <span className="mini-kicker">НОВЫЙ КВЕСТ</span>
                <h2>{sent ? "Заявка отправлена!" : "Для связи со мной"}</h2>
                <p>{sent ? "Мия скоро напишет тебе для уточнения деталей." : "Оставь контакты и пару слов об идее. Я отвечу в течение дня."}</p>
                {product && !sent && (
                    <div className="order-design">
                        <div className="order-product-photo">
                            <Image src={asset(product.src)} alt={product.title} fill sizes="90px"/>
                        </div>
                        <div>
                            <b>{product.title}</b>
                            <span>{product.phoneModel} · {formatPrice(product.price)}</span>
                            <Link href="/order" className="plain-link">заказать свой дизайн</Link>
                        </div>
                    </div>
                )}
                {design && !sent && (
                    <div className="order-design">
                        <CaseCanvas design={design} svgRef={svgRef}/>
                        <div>
                            <b>Макет из конструктора</b>
                            <span>{design.phone.width} × {design.phone.height} мм</span>
                            <button type="button" className="plain-link" onClick={() => {
                                clearOrderDesign();
                                setDesign(null);
                            }}>убрать из заказа
                            </button>
                        </div>
                    </div>
                )}
            </div>
            {sent ? (
                <Button color="yellow" onClick={() => window.location.reload()}>создать ещё одну</Button>
            ) : (
                // Не action={formAction}: React очищает такую форму после отправки, и при ошибке пропал бы весь текст
                <form onSubmit={(event) => {
                    event.preventDefault();
                    const formData = new FormData(event.currentTarget);
                    startTransition(() => formAction(formData));
                }}>
                    <label>Как тебя зовут?<input required name="name" maxLength={100} placeholder="Твоё имя"/></label>
                    <label>Куда написать?<input required name="contact" maxLength={200} placeholder="@ник или почта"/></label>
                    {product ? (
                        <>
                            <input type="hidden" name="product" value={product.id}/>
                            <label className="order-wide">
                                Комментарий к покупке
                                <textarea required name="idea" maxLength={3000}
                                          defaultValue={`Хочу купить готовый чехол «${product.title}» (${product.phoneModel}).`}/>
                            </label>
                        </>
                    ) : (
                        <>
                            <label>Модель телефона<input name="phoneModel" maxLength={100} placeholder="Например, iPhone 16 Pro"/></label>
                            <label>
                                Уровень сложности
                                <select name="level" defaultValue="">
                                    <option value="">Пока не знаю</option>
                                    <option value="easy">Лёгкий</option>
                                    <option value="medium">Средний</option>
                                    <option value="hard">Сложный</option>
                                </select>
                            </label>
                            <label className="order-wide">
                                Твоя идея
                                <textarea required name="idea" maxLength={3000} placeholder="Герой, фон, пожелания..."/>
                            </label>
                        </>
                    )}
                    {/* Ловушка для ботов: людям не видна */}
                    <label className="order-trap" aria-hidden="true">
                        Сайт<input name="website" tabIndex={-1} autoComplete="off"/>
                    </label>
                    <label className="order-consent order-wide">
                        <input type="checkbox" name="consent" required/>
                        <span>
                            Согласен(на) на обработку персональных данных по{" "}
                            <Link href="/privacy" target="_blank">политике конфиденциальности</Link>
                        </span>
                    </label>
                    {state.status === "error" && <p className="order-error order-wide" role="alert">{state.message}</p>}
                    <Button color="green" type="submit" iconEnd="→" disabled={pending}>
                        {pending ? "отправляем..." : "отправить заявку"}
                    </Button>
                </form>
            )}
        </section>
    );
}
