"use client";

import Image from "next/image";
import Link from "next/link";
import { startTransition, useActionState, useRef } from "react";
import { type OrderState, submitOrder } from "@/app/(site)/order/actions";
import Button from "@/components/Button/Button";
import CasePreview from "@/components/CasePreview/CasePreview";
import Mascot from "@/components/Mascot/Mascot";
import { asset } from "@/lib/asset";
import { type CaseDesign, clearOrderDesign, orderDesignStore } from "@/lib/caseDesign";
import { constructorDraftStore } from "@/lib/constructorDraftStore";
import { exportCasePng } from "@/lib/exportCasePng";
import type { Product } from "@/lib/content";
import { formatPrice } from "@/lib/formatPrice";
import { clearOrderDraft, EMPTY_DRAFT, orderDraftStore, updateOrderDraft } from "@/lib/orderDraft";
import { referencesStore } from "@/lib/referencesStore";
import { useBrowserStore } from "@/lib/useBrowserStore";
import OrderHandoff from "@/components/OrderHandoff/OrderHandoff";
import OrderReferences from "@/components/OrderReferences/OrderReferences";
import "./Order.css";

/** Файл для отправки. Расширение обязательно: без него Payload склеивает имя при совпадениях («source-2.source-1») */
const namedFile = (blob: Blob, name: string) => {
  const extension = blob.type.split("/")[1]?.replace("jpeg", "jpg").replace(/\+.*/, "") || "png";
  return new File([blob], `${name}.${extension}`, { type: blob.type });
};

/** Добавляет к форме макет: JSON без картинок, сами картинки файлами и PNG-превью */
async function appendDesign(formData: FormData, design: CaseDesign, svg: SVGSVGElement | null) {
  const sources = [...new Set(design.layers.map((layer) => layer.src))];
  for (const [index, src] of sources.entries()) {
    formData.append("sources", namedFile(await (await fetch(src)).blob(), `source-${index + 1}`));
  }
  const layers = design.layers.map(({ src, ...layer }) => ({
    ...layer,
    src: `source:${sources.indexOf(src)}`,
  }));
  formData.set("design", JSON.stringify({ ...design, layers }));
  if (svg) {
    formData.set(
      "preview",
      new File([await exportCasePng(svg, design)], "preview.png", { type: "image/png" }),
    );
  }
}

const initialState: OrderState = { status: "idle" };

/** product — готовый чехол с витрины: тогда заявка — покупка именно его, макет из конструктора не прикладываем */
export default function Order({ product }: { product?: Product }) {
  // Макет из конструктора («Добавить в заказ»); к покупке готового чехла не прикладываем
  const storedDesign = useBrowserStore(orderDesignStore);
  const design = product ? null : storedDesign;
  const svgRef = useRef<SVGSVGElement>(null);
  // Текст формы — черновик в браузере: переживает уход в конструктор и перезагрузку страницы
  const draft = useBrowserStore(orderDraftStore) ?? EMPTY_DRAFT;

  const [state, formAction, pending] = useActionState(
    async (prev: OrderState, formData: FormData) => {
      if (design) {
        try {
          await appendDesign(formData, design, svgRef.current);
        } catch {
          return {
            status: "error",
            message: "Не удалось подготовить макет. Уберите его из заказа и попробуйте снова.",
          } as const;
        }
      }
      if (!product) {
        // Картинка, выбранная прямо перед отправкой, ещё сжимается — ждём, иначе она не уйдёт с заявкой
        await referencesStore.settled();
        for (const [index, reference] of referencesStore.get().items.entries()) {
          formData.append("references", namedFile(reference.blob, `reference-${index + 1}`));
        }
      }
      let result: OrderState;
      try {
        result = await submitOrder(prev, formData);
      } catch {
        // Обрыв сети или запрос больше лимита сервера: исключение иначе ушло бы мимо формы
        return {
          status: "error",
          message:
            "Не получилось отправить заявку: проверь интернет и попробуй ещё раз. Если не помогло — убери часть картинок.",
        } as const;
      }
      // Заявка ушла — макет, черновик и референсы в браузере больше не нужны
      if (result.status === "success") {
        clearOrderDesign();
        clearOrderDraft();
        void referencesStore.clear();
        constructorDraftStore.clear();
      }
      return result;
    },
    initialState,
  );

  const sent = state.status === "success";
  const orderId = state.status === "success" ? state.orderId : undefined;

  return (
    <section
      className="order"
      id="order">
      <div className={sent ? "order-cover-sent" : undefined}>
        <Mascot
          pose={sent ? "love" : "painter"}
          className="order-mascot"
        />
        <h2>{sent ? "Заявка отправлена!" : "Для связи со мной"}</h2>
        <p>
          {!sent
            ? "Оставь почту и пару слов об идее. Обсудим всё в Telegram."
            : `Спасибо! Я получила ${product ? "твою заявку" : "твою идею"} и скоро свяжусь с тобой в Telegram.`}
        </p>
        {product && !sent && (
          <div className="order-design">
            <div className="order-product-photo">
              <Image
                src={asset(product.src)}
                alt={product.title}
                fill
                sizes="90px"
              />
            </div>
            <div>
              <b>{product.title}</b>
              <span>
                {product.phoneModel} · {formatPrice(product.price)}
              </span>
              <Link
                href="/order"
                className="plain-link">
                заказать свой дизайн
              </Link>
            </div>
          </div>
        )}
        {design && !sent && (
          <div className="order-design">
            {/* Клик возвращает к макету: он становится рабочим макетом конструктора */}
            <Link
              href="/constructor"
              className="order-design-link"
              aria-label="Открыть макет в конструкторе"
              onClick={() => constructorDraftStore.set(design)}>
              <CasePreview
                design={design}
                svgRef={svgRef}
              />
            </Link>
            <div>
              <b>Макет из конструктора</b>
              <span>
                {design.phone.width} × {design.phone.height} мм
              </span>
              <button
                type="button"
                className="plain-link"
                onClick={clearOrderDesign}>
                убрать из заказа
              </button>
            </div>
          </div>
        )}
        {!product && !sent && <OrderReferences constructorHint={!design} />}
      </div>
      {sent ? (
        <div className="order-sent">{orderId && <OrderHandoff orderId={orderId} />}</div>
      ) : (
        // Не action={formAction}: React очищает такую форму после отправки, и при ошибке пропал бы весь текст
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            startTransition(() => formAction(formData));
          }}>
          <label>
            Как тебя зовут?
            <input
              required
              name="name"
              maxLength={100}
              placeholder="Твоё имя"
              value={draft.name}
              onChange={(event) => updateOrderDraft({ name: event.target.value })}
            />
          </label>
          <label>
            Твоя почта
            <input
              required
              type="email"
              name="email"
              maxLength={200}
              placeholder="name@mail.ru"
              value={draft.email}
              onChange={(event) => updateOrderDraft({ email: event.target.value })}
            />
          </label>
          {product ? (
            <>
              <input
                type="hidden"
                name="product"
                value={product.id}
              />
              {/* Не из черновика: там идея своего дизайна, её покупка готового чехла не трогает */}
              <label className="order-wide">
                Комментарий к покупке
                <textarea
                  required
                  name="idea"
                  maxLength={3000}
                  defaultValue={`Хочу купить готовый чехол «${product.title}» (${product.phoneModel}).`}
                />
              </label>
            </>
          ) : (
            <>
              <label>
                Модель телефона
                <input
                  name="phoneModel"
                  maxLength={100}
                  placeholder="Например, iPhone 16 Pro"
                  value={draft.phoneModel}
                  onChange={(event) => updateOrderDraft({ phoneModel: event.target.value })}
                />
              </label>
              <label>
                Уровень сложности
                <select
                  name="level"
                  value={draft.level}
                  onChange={(event) => updateOrderDraft({ level: event.target.value })}>
                  <option value="">Пока не знаю</option>
                  <option value="easy">Лёгкий</option>
                  <option value="medium">Средний</option>
                  <option value="hard">Сложный</option>
                </select>
              </label>
              <label className="order-wide">
                Твоя идея
                <textarea
                  required
                  name="idea"
                  maxLength={3000}
                  placeholder="Герой, фон, пожелания…"
                  value={draft.idea}
                  onChange={(event) => updateOrderDraft({ idea: event.target.value })}
                />
              </label>
            </>
          )}
          {/* Ловушка для ботов: людям не видна */}
          <label
            className="order-trap"
            aria-hidden="true">
            Сайт
            <input
              name="website"
              tabIndex={-1}
              autoComplete="off"
            />
          </label>
          <label className="order-consent order-wide">
            <input
              type="checkbox"
              name="consent"
              required
            />
            <span>
              Согласен(на) на обработку персональных данных по{" "}
              <Link
                href="/privacy"
                target="_blank">
                политике конфиденциальности
              </Link>
            </span>
          </label>
          {state.status === "error" && (
            <p
              className="order-error order-wide"
              role="alert">
              {state.message}
            </p>
          )}
          <Button
            color="green"
            type="submit"
            iconEnd="→"
            disabled={pending}>
            {pending ? "отправляем…" : "отправить заявку"}
          </Button>
        </form>
      )}
    </section>
  );
}
