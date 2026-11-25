"use client";

import Image from "next/image";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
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
import {
  firstInvalidField,
  type OrderField,
  type OrderFieldErrors,
  validateOrder,
} from "@/lib/orderValidation";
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

const IDEA_MAX = 3000;
/** С этой длины под идеей виден счётчик: иначе на лимите ввод обрывается молча */
const IDEA_COUNTER_FROM = 2500;

/** Миллиметры по-русски: 71,5 × 147,6 */
const mm = (value: number) => value.toLocaleString("ru-RU");

const initialState: OrderState = { status: "idle" };

/** product — готовый чехол с витрины: тогда заявка — покупка именно его, макет из конструктора не прикладываем.
    productGone — по ссылке пришли за чехлом, которого на витрине уже нет:
    taken — его забронировали или купили, missing — он скрыт или ссылка неверная (о продаже тогда не утверждаем) */
export default function Order({
  product,
  productGone,
}: {
  product?: Product;
  productGone?: "taken" | "missing";
}) {
  // Макет из конструктора («Добавить в заказ»); к покупке готового чехла не прикладываем
  const storedDesign = useBrowserStore(orderDesignStore);
  const design = product ? null : storedDesign;
  const svgRef = useRef<SVGSVGElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  // Текст формы — черновик в браузере: переживает уход в конструктор и перезагрузку страницы
  const draft = useBrowserStore(orderDraftStore) ?? EMPTY_DRAFT;
  const [fieldErrors, setFieldErrors] = useState<OrderFieldErrors>({});
  // Поле, на которое перевести фокус, когда его ошибка появится на экране
  const focusRef = useRef<OrderField | null>(null);

  const showErrors = (errors: OrderFieldErrors) => {
    focusRef.current = firstInvalidField(errors) ?? null;
    setFieldErrors(errors);
  };

  // Фокус — после отрисовки ошибки: скринридер прочитает её вместе с полем (aria-describedby),
  // а на телефоне поле с ошибкой прокрутится в видимую часть, даже если оно далеко над кнопкой
  useEffect(() => {
    const field = focusRef.current;
    focusRef.current = null;
    if (!field) return;
    const input = formRef.current?.elements.namedItem(field);
    if (input instanceof HTMLElement) input.focus();
  }, [fieldErrors]);

  const clearError = (field: OrderField) =>
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));

  const [state, formAction, pending] = useActionState(
    async (prev: OrderState, formData: FormData): Promise<OrderState> => {
      if (design) {
        try {
          await appendDesign(formData, design, svgRef.current);
        } catch {
          return {
            status: "error",
            message: "Не получилось подготовить макет. Убери его из заказа и попробуй снова.",
          };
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
        };
      }
      // Ошибку конкретного поля сервер возвращает с его именем — показываем у поля
      if (result.status === "error" && result.field) {
        showErrors({ [result.field]: result.message });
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
  const formError = state.status === "error" && !state.field ? state.message : undefined;

  /** Подпись ошибки под полем и атрибуты, которые связывают её с полем.
      Без role="alert": при пустой отправке иначе разом зачитывались бы все ошибки — фокус на поле читает его ошибку */
  const errorProps = (field: OrderField) =>
    fieldErrors[field]
      ? { "aria-invalid": true, "aria-describedby": `order-error-${field}` }
      : undefined;
  const errorText = (field: OrderField) =>
    fieldErrors[field] && (
      <span
        id={`order-error-${field}`}
        className="order-field-error">
        {fieldErrors[field]}
      </span>
    );

  /** Заголовок обложки — под то, с чем пришёл посетитель */
  const title = sent
    ? "Заявка отправлена!"
    : productGone === "taken"
      ? "Этот чехол уже нашёл хозяина"
      : productGone === "missing"
        ? "Этого чехла нет в лавке"
        : product
          ? "Хочешь этот чехол?"
          : design
            ? "Макет готов!"
            : "Какой чехол нарисовать?";

  const lead = sent ? (
    `Спасибо! Я получила ${product ? "твою заявку" : "твою идею"} и скоро свяжусь с тобой в Telegram.`
  ) : productGone ? (
    <>
      {productGone === "taken" ? "Его забронировали или купили." : "Возможно, ссылка устарела."}{" "}
      Загляни в{" "}
      <Link
        href="/shop"
        className="plain-link">
        лавку
      </Link>{" "}
      — там есть другие, или опиши свою идею, и я нарисую новый.
    </>
  ) : product ? (
    "Оставь контакты, и он будет ждать тебя. Детали обсудим в Telegram."
  ) : design ? (
    "Осталось оставить контакты и пару слов к нему. Обсудим всё в Telegram."
  ) : (
    "Оставь контакты и пару слов об идее. Обсудим всё в Telegram."
  );

  return (
    <section
      className="order"
      id="order">
      <div className={sent ? "order-cover-sent" : undefined}>
        <Mascot
          pose={sent ? "love" : "painter"}
          className="order-mascot"
        />
        <h1>{title}</h1>
        <p>{lead}</p>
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
                {mm(design.phone.width)} × {mm(design.phone.height)} мм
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
      </div>
      {sent ? (
        <div className="order-sent">{orderId && <OrderHandoff orderId={orderId} />}</div>
      ) : (
        // Не action={formAction}: React очищает такую форму после отправки, и при ошибке пропал бы весь текст.
        // noValidate: ошибки показываем сами, у поля и голосом Сони
        <form
          ref={formRef}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            // Ошибки — своими словами у поля, а не пузырями браузера; почта проверяется до загрузки картинок
            const errors = validateOrder(formData);
            showErrors(errors);
            if (firstInvalidField(errors)) return;
            startTransition(() => formAction(formData));
          }}>
          <fieldset className="order-group">
            <legend>О тебе</legend>
            <div className="order-field">
              <label>
                Как тебя зовут?
                <input
                  required
                  name="name"
                  maxLength={100}
                  placeholder="Твоё имя"
                  autoComplete="name"
                  value={draft.name}
                  {...errorProps("name")}
                  onChange={(event) => {
                    updateOrderDraft({ name: event.target.value });
                    clearError("name");
                  }}
                />
              </label>
              {errorText("name")}
            </div>
            <div className="order-field">
              <label>
                Твоя почта
                <input
                  required
                  type="email"
                  name="email"
                  maxLength={200}
                  placeholder="name@mail.ru"
                  autoComplete="email"
                  value={draft.email}
                  {...errorProps("email")}
                  onChange={(event) => {
                    updateOrderDraft({ email: event.target.value });
                    clearError("email");
                  }}
                />
              </label>
              {errorText("email")}
            </div>
            <div className="order-field">
              <label>
                <span>
                  Твой Telegram <span className="order-optional">если хочешь</span>
                </span>
                <input
                  name="telegram"
                  maxLength={100}
                  placeholder="@nickname"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={draft.telegram}
                  aria-describedby={
                    fieldErrors.telegram ? "order-error-telegram" : "order-telegram-hint"
                  }
                  aria-invalid={fieldErrors.telegram ? true : undefined}
                  onChange={(event) => {
                    updateOrderDraft({ telegram: event.target.value });
                    clearError("telegram");
                  }}
                />
              </label>
              {errorText("telegram") || (
                <span
                  id="order-telegram-hint"
                  className="order-hint">
                  Тогда я смогу написать тебе первой
                </span>
              )}
            </div>
          </fieldset>
          {product ? (
            <fieldset className="order-group">
              <legend>О покупке</legend>
              <input
                type="hidden"
                name="product"
                value={product.id}
              />
              {/* Не из черновика: там идея своего дизайна, её покупка готового чехла не трогает */}
              <div className="order-field order-wide">
                <label>
                  Комментарий к покупке
                  <textarea
                    required
                    name="idea"
                    maxLength={IDEA_MAX}
                    defaultValue={`Хочу купить готовый чехол «${product.title}» (${product.phoneModel}).`}
                    {...errorProps("idea")}
                    onChange={() => clearError("idea")}
                  />
                </label>
                {errorText("idea")}
              </div>
            </fieldset>
          ) : (
            <fieldset className="order-group">
              <legend>О чехле</legend>
              <div className="order-field">
                <label>
                  <span>
                    Модель телефона <span className="order-optional">если знаешь</span>
                  </span>
                  <input
                    name="phoneModel"
                    maxLength={100}
                    placeholder="Например, iPhone 16 Pro"
                    value={draft.phoneModel}
                    onChange={(event) => updateOrderDraft({ phoneModel: event.target.value })}
                  />
                </label>
              </div>
              <div className="order-field">
                <label>
                  <span>
                    Уровень сложности <span className="order-optional">если знаешь</span>
                  </span>
                  <select
                    name="level"
                    value={draft.level}
                    aria-describedby="order-level-hint"
                    onChange={(event) => updateOrderDraft({ level: event.target.value })}>
                    <option value="">Пока не знаю</option>
                    <option value="easy">Лёгкий</option>
                    <option value="medium">Средний</option>
                    <option value="hard">Сложный</option>
                  </select>
                </label>
                <span
                  id="order-level-hint"
                  className="order-hint">
                  Чем отличаются — в{" "}
                  <Link
                    href="/prices"
                    className="plain-link">
                    ценах
                  </Link>
                </span>
              </div>
              <div className="order-field order-wide">
                <label>
                  Твоя идея
                  <textarea
                    required
                    name="idea"
                    maxLength={IDEA_MAX}
                    placeholder="Герой, фон, пожелания…"
                    value={draft.idea}
                    {...errorProps("idea")}
                    onChange={(event) => {
                      updateOrderDraft({ idea: event.target.value });
                      clearError("idea");
                    }}
                  />
                </label>
                {errorText("idea")}
                {draft.idea.length >= IDEA_COUNTER_FROM && (
                  <span
                    className="order-hint order-counter"
                    aria-live="polite">
                    {draft.idea.length} из {IDEA_MAX}
                  </span>
                )}
              </div>
              {/* Референсы — сразу за идеей: картинки дополняют её описание */}
              <OrderReferences constructorHint={!design} />
            </fieldset>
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
          <div className="order-field">
            <label className="order-consent">
              <input
                type="checkbox"
                name="consent"
                required
                {...errorProps("consent")}
                onChange={() => clearError("consent")}
              />
              <span>
                Я согласен(на) на обработку персональных данных по{" "}
                <Link
                  href="/privacy"
                  target="_blank">
                  политике конфиденциальности
                </Link>
              </span>
            </label>
            {errorText("consent")}
          </div>
          {formError && (
            <p
              className="order-error"
              role="alert">
              {formError}
            </p>
          )}
          <div className="order-submit">
            <Button
              color="green"
              type="submit"
              disabled={pending}>
              {pending ? "Отправляем…" : "Отправить Соне"}
            </Button>
            <p>
              {product
                ? "Это ни к чему не обязывает: детали обсудим в Telegram"
                : "Это ни к чему не обязывает: цену и детали обсудим в Telegram"}
            </p>
          </div>
        </form>
      )}
    </section>
  );
}
