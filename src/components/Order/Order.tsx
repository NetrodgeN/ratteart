"use client";

import Image from "next/image";
import Link from "next/link";
import {
  type ReactNode,
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import { type OrderState, submitOrder } from "@/app/(site)/order/actions";
import Button from "@/components/Button/Button";
import CasePreview from "@/components/CasePreview/CasePreview";
import Icon from "@/components/Icon/Icon";
import { useLightbox } from "@/components/Lightbox/useLightbox";
import { goals } from "@/lib/analyticsGoals";
import { asset } from "@/lib/asset";
import { type CaseDesign, clearOrderDesign, orderDesignStore } from "@/lib/caseDesign";
import { constructorDraftStore } from "@/lib/constructorDraftStore";
import { exportCasePng } from "@/lib/exportCasePng";
import type { LevelOption, Product } from "@/lib/content";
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
  // PNG запускаем первым: exportCasePng клонирует SVG синхронно, пока предпросмотр ещё показывает
  // этот же design. После await другая вкладка может приложить другой макет, и PNG разошёлся бы с JSON
  const preview = svg ? exportCasePng(svg, design) : null;
  const sources = [...new Set(design.layers.map((layer) => layer.src))];
  for (const [index, src] of sources.entries()) {
    formData.append("sources", namedFile(await (await fetch(src)).blob(), `source-${index + 1}`));
  }
  const layers = design.layers.map(({ src, ...layer }) => ({
    ...layer,
    src: `source:${sources.indexOf(src)}`,
  }));
  formData.set("design", JSON.stringify({ ...design, layers }));
  if (preview) {
    formData.set("preview", new File([await preview], "preview.png", { type: "image/png" }));
  }
}

/** Введённое клиентом Вебвизор не записывает (GLOSSARY.md: согласие на аналитику) */
const MASKED = "ym-hide-content ym-disable-keys";

const IDEA_MAX = 3000;
/** С этой длины под идеей виден счётчик: иначе на лимите ввод обрывается молча */
const IDEA_COUNTER_FROM = 2500;

/** Ответ сервера плюс имя из формы: экран успеха обращается по имени, а черновик к тому времени очищен */
type SentState = OrderState & { name?: string };

const initialState: SentState = { status: "idle" };

/** Как обратиться на экране успеха: первое слово имени, без фамилии */
const firstName = (formData: FormData) => {
  const name = formData.get("name");
  return typeof name === "string" ? name.trim().split(/\s+/)[0].slice(0, 30) : "";
};

/** product — готовый чехол с витрины: тогда заявка — покупка именно его, макет из конструктора не прикладываем.
    productGone — по ссылке пришли за чехлом, которого на витрине уже нет:
    taken — его забронировали или купили, missing — он скрыт или ссылка неверная (о продаже тогда не утверждаем).
    levels — уровни сложности с названиями из админки, как на странице цен; «Цены» не заполнены — пусто,
    и уровень не спрашиваем */
export default function Order({
  product,
  productGone,
  levels,
}: {
  product?: Product;
  productGone?: "taken" | "missing";
  levels: LevelOption[];
}) {
  // Макет из конструктора («Добавить в заказ»); к покупке готового чехла не прикладываем
  const storedDesign = useBrowserStore(orderDesignStore);
  const design = product ? null : storedDesign;
  // Предпросмотр выбранного готового чехла во весь экран
  const productPreview = useLightbox(product ? [product] : []);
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
    async (prev: SentState, formData: FormData): Promise<SentState> => {
      if (design) {
        try {
          await appendDesign(formData, design, svgRef.current);
        } catch {
          goals.orderError("design");
          return {
            status: "error",
            reason: "design",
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
        goals.orderError("network");
        return {
          status: "error",
          reason: "network",
          message:
            "Не получилось отправить заявку: проверь интернет и попробуй ещё раз. Если не помогло — убери часть картинок.",
        };
      }
      if (result.status === "error") goals.orderError(result.reason);
      // Ошибку конкретного поля сервер возвращает с его именем — показываем у поля
      if (result.status === "error" && result.field) {
        showErrors({ [result.field]: result.message });
      }
      // Заявка ушла — макет, черновик и референсы в браузере больше не нужны
      if (result.status === "success") {
        // Без номера — только ответ боту в ловушке
        if (result.orderId !== undefined) goals.orderSubmit();
        clearOrderDesign();
        clearOrderDraft();
        void referencesStore.clear();
        constructorDraftStore.clear();
        return { ...result, name: firstName(formData) };
      }
      return result;
    },
    initialState,
  );

  const sent = state.status === "success";
  const orderId = state.status === "success" ? state.orderId : undefined;
  const formError = state.status === "error" && !state.field ? state.message : undefined;
  const showCounter = draft.idea.length >= IDEA_COUNTER_FROM;

  /** Атрибуты, которые связывают поле с его ошибкой.
      Без role="alert": при пустой отправке иначе разом зачитывались бы все ошибки — фокус на поле читает его ошибку.
      aria-invalid="false" явно: без него Firefox и Safari объявляют пустое required-поле неверным ещё до ввода.
      hint — id постоянной подсказки, когда ошибки нет */
  const errorProps = (field: OrderField, hint?: string) => ({
    "aria-invalid": Boolean(fieldErrors[field]),
    "aria-describedby": fieldErrors[field] ? `order-error-${field}` : hint,
  });

  /** Ошибка на верхней рамке поля — поверх неё, поэтому ничего не сдвигает. Одной строкой: тексты
      в orderValidation.ts короткие, обрезка в CSS — страховка. Лежит внутри <label>, поэтому aria-hidden:
      иначе вошла бы в имя поля; скринридер читает её через aria-describedby. idle — что на рамке без ошибки */
  const frameTag = (field: OrderField, idle?: ReactNode) =>
    fieldErrors[field] ? (
      <span
        id={`order-error-${field}`}
        className="order-tag order-field-error"
        aria-hidden="true">
        {fieldErrors[field]}
      </span>
    ) : (
      idle
    );

  /** Обязательная отметка под формой. Ошибка — в просвете над галочкой: появившись, ничего не сдвигает.
      Текстом, а не только розовой обводкой галочки: цвет различают не все */
  const consentBox = (field: "policy" | "consent", text: ReactNode) => (
    <div className="order-field order-consent-field">
      {fieldErrors[field] && (
        <span
          id={`order-error-${field}`}
          className="order-consent-error">
          {fieldErrors[field]}
        </span>
      )}
      <label className="order-consent">
        <input
          type="checkbox"
          name={field}
          required
          {...errorProps(field)}
          onChange={() => clearError(field)}
        />
        <span>{text}</span>
      </label>
    </div>
  );

  /** Заголовок обложки — под то, с чем пришёл посетитель */
  const title = sent
    ? "Заявка отправлена!"
    : productGone === "taken"
      ? "Этот чехол уже нашёл хозяина"
      : productGone === "missing"
        ? "Этого чехла нет среди готовых"
        : product
          ? "Хочешь этот чехол?"
          : design
            ? "Макет готов!"
            : "Какой чехол нарисовать?";

  const sentName = state.status === "success" ? state.name : undefined;
  const lead = sent ? (
    <>
      Спасибо{sentName && ", "}
      {sentName && <span className="ym-hide-content">{sentName}</span>}! Я получила{" "}
      {product ? "твою заявку" : "твою идею"} — сейчас продолжим в Telegram.
    </>
  ) : productGone ? (
    <>
      {productGone === "taken" ? "Его забронировали или купили." : "Возможно, ссылка устарела."}{" "}
      Загляни в{" "}
      <Link
        href="/shop"
        className="plain-link">
        готовые чехлы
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
        <h1>{title}</h1>
        <p>{lead}</p>
        {product && !sent && (
          <div className="order-design">
            <button
              type="button"
              className="order-product-photo"
              aria-label={`Рассмотреть «${product.title}»`}
              onClick={() => productPreview.open(0)}>
              <Image
                src={asset(product.src)}
                alt={product.title}
                fill
                sizes="90px"
              />
            </button>
            {productPreview.lightbox}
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
          // Макет висит на стене во всю ширину колонки: паспарту, под ним этикетка, как у работ в зале
          <figure className="order-work">
            {/* Клик возвращает к макету: он становится рабочим макетом конструктора */}
            <Link
              href="/constructor"
              className="order-work-link ym-hide-content"
              aria-label="Открыть макет в конструкторе"
              onClick={() => constructorDraftStore.set(design)}>
              <CasePreview
                design={design}
                svgRef={svgRef}
              />
            </Link>
            <figcaption>
              <b>Макет из конструктора</b>
              <button
                type="button"
                className="plain-link"
                onClick={clearOrderDesign}>
                убрать из заказа
              </button>
            </figcaption>
          </figure>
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
          onChange={goals.orderStart}
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            // Ошибки — своими словами у поля, а не пузырями браузера; почта проверяется до загрузки картинок
            const errors = validateOrder(formData);
            showErrors(errors);
            const invalid = firstInvalidField(errors);
            if (invalid) {
              goals.orderError(`field_${invalid}`);
              return;
            }
            startTransition(() => formAction(formData));
          }}>
          <fieldset className="order-group">
            <legend>О тебе</legend>
            {/* Имя — во всю ширину, почта и Telegram рядом: оба способа связи одной строкой */}
            <div className="order-field order-wide">
              <label>
                Как тебя зовут?
                <span className="order-control">
                  <input
                    required
                    name="name"
                    className={MASKED}
                    maxLength={100}
                    placeholder="Твоё имя"
                    autoComplete="name"
                    enterKeyHint="next"
                    value={draft.name}
                    {...errorProps("name")}
                    onChange={(event) => {
                      updateOrderDraft({ name: event.target.value });
                      clearError("name");
                    }}
                  />
                  {frameTag("name")}
                </span>
              </label>
            </div>
            <div className="order-field">
              <label>
                Твоя почта
                <span className="order-control">
                  <input
                    required
                    type="email"
                    name="email"
                    className={MASKED}
                    maxLength={200}
                    placeholder="name@mail.ru"
                    autoComplete="email"
                    enterKeyHint="next"
                    value={draft.email}
                    {...errorProps("email")}
                    onChange={(event) => {
                      updateOrderDraft({ email: event.target.value });
                      clearError("email");
                    }}
                  />
                  {frameTag("email")}
                </span>
              </label>
            </div>
            <div className="order-field">
              <label>
                Твой Telegram
                <span className="order-control">
                  <input
                    required
                    name="telegram"
                    className={MASKED}
                    maxLength={100}
                    placeholder="@nickname"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="next"
                    value={draft.telegram}
                    {...errorProps("telegram")}
                    onChange={(event) => {
                      updateOrderDraft({ telegram: event.target.value });
                      clearError("telegram");
                    }}
                  />
                  {frameTag("telegram")}
                </span>
              </label>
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
                  <span className="order-control">
                    <textarea
                      required
                      name="idea"
                      className={MASKED}
                      maxLength={IDEA_MAX}
                      defaultValue={`Хочу купить готовый чехол «${product.title}» (${product.phoneModel}).`}
                      {...errorProps("idea")}
                      onChange={() => clearError("idea")}
                    />
                    {frameTag("idea")}
                  </span>
                </label>
              </div>
            </fieldset>
          ) : (
            <fieldset className="order-group">
              <legend>О чехле</legend>
              <div className={levels.length > 0 ? "order-field" : "order-field order-wide"}>
                <label>
                  Модель телефона
                  <span className="order-control">
                    <input
                      required
                      name="phoneModel"
                      className={MASKED}
                      maxLength={100}
                      placeholder="Например, iPhone 16 Pro"
                      enterKeyHint="next"
                      value={draft.phoneModel}
                      {...errorProps("phoneModel")}
                      onChange={(event) => {
                        updateOrderDraft({ phoneModel: event.target.value });
                        clearError("phoneModel");
                      }}
                    />
                    {frameTag("phoneModel")}
                  </span>
                </label>
              </div>
              {levels.length > 0 && (
                <div className="order-field">
                  <label>
                    <span>
                      Уровень сложности <span className="order-optional">- необязательно</span>
                    </span>
                    <select
                      name="level"
                      className={MASKED}
                      value={draft.level}
                      aria-describedby="order-level-hint"
                      onChange={(event) => updateOrderDraft({ level: event.target.value })}>
                      <option value="">Пока не знаю</option>
                      {levels.map((level) => (
                        <option
                          key={level.id}
                          value={level.id}>
                          {level.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <span
                    id="order-level-hint"
                    className="order-hint">
                    Чем отличаются — в{" "}
                    <Link
                      href="/prices#levels"
                      className="plain-link">
                      ценах
                    </Link>
                  </span>
                </div>
              )}
              <div className="order-field order-wide">
                <label>
                  Твоя идея
                  <span className="order-control">
                    <textarea
                      required
                      name="idea"
                      className={MASKED}
                      maxLength={IDEA_MAX}
                      placeholder="Герой, фон, пожелания…"
                      value={draft.idea}
                      {...errorProps("idea", showCounter ? "order-idea-counter" : undefined)}
                      onChange={(event) => {
                        updateOrderDraft({ idea: event.target.value });
                        clearError("idea");
                      }}
                    />
                    {/* Счётчик — на рамке там же, где ошибка: ошибка его заменяет (она пропадает при вводе) */}
                    {frameTag(
                      "idea",
                      showCounter && (
                        <span
                          id="order-idea-counter"
                          className="order-tag order-counter"
                          aria-hidden="true">
                          {draft.idea.length} из {IDEA_MAX}
                        </span>
                      ),
                    )}
                  </span>
                </label>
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
          {consentBox(
            "policy",
            <>
              Я ознакомился(-ась) с настоящим согласием и Политикой обработки персональных данных,
              размещённой по адресу{" "}
              <Link
                href="/privacy"
                target="_blank">
                Политика обработки персональных данных пользователей сайта
              </Link>
            </>,
          )}
          {consentBox(
            "consent",
            <>
              Я даю согласие на обработку персональных данных в случаях и на условиях,
              предусмотренных{" "}
              <Link
                href="/consent"
                target="_blank">
                Согласием на обработку персональных данных
              </Link>
            </>,
          )}
          <div className="order-submit">
            <Button
              color="ink"
              size="lg"
              type="submit"
              disabled={pending}
              iconStart={<Icon name="send" />}>
              {pending ? "Отправляем…" : "Отправить Соне"}
            </Button>
          </div>
          {/* Под кнопкой, а не над ней: появившись, ошибка не сдвигает кнопку и поля */}
          {formError && (
            <p
              className="order-error"
              role="alert">
              {formError}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
