import { useState } from "react";

const menu = [
  ["Главная", "top"],
  ["Портфолио", "portfolio"],
  ["Цены", "prices"],
  ["Отзывы", "reviews"],
  ["Купить", "order"],
  ["Конструктор", "customizer"],
  ["Вопросы", "faq"],
  ["Мой аккаунт", "account"],
];

const quests = [
  {
    label: "Новый заказ",
    text: "Заполнить форму для оформления заказа",
    color: "green",
    target: "order",
  },
  {
    label: "Обучение",
    text: "Познакомиться с этапами: от эскиза до готовой работы",
    color: "yellow",
    target: "tutorials",
  },
  {
    label: "Цены",
    text: "Прайс-лист и руководство по ценообразованию",
    color: "pink",
    target: "prices",
  },
  {
    label: "Конструктор",
    text: "Инструмент, который поможет визуализировать твою задумку",
    color: "blue",
    target: "customizer",
  },
  {
    label: "Купить готовые",
    text: "Уже расписанные чехлы ждут своих владельцев",
    color: "purple",
    target: "portfolio",
  },
];

const works = [
  { title: "Лесной дух", type: "аниме", color: "mint", symbol: "✦" },
  { title: "Герой ночи", type: "игры", color: "coral", symbol: "★" },
  { title: "Магический кот", type: "комиксы", color: "lilac", symbol: "◆" },
];

const reviews = [
  {
    name: "Кот",
    score: "★★★★★",
    text: "Всё чётко! Получилось даже лучше, чем я представляла.",
    case: "mint",
  },
  {
    name: "Лера",
    score: "★★★★★",
    text: "Мой любимый персонаж теперь всегда со мной. Спасибо!",
    case: "coral",
  },
  {
    name: "Саша",
    score: "★★★★★",
    text: "Очень бережная работа и приятное общение на каждом этапе.",
    case: "lilac",
  },
];

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

function CaseArt({ color = "mint", symbol = "✦" }: { color?: string; symbol?: string }) {
  return (
    <div className={`case-art case-${color}`} aria-hidden="true">
      <span className="case-camera"><i /><i /></span>
      <span className="case-spark spark-a">+</span>
      <span className="case-spark spark-b">·</span>
      <strong>{symbol}</strong>
      <span className="case-wave" />
    </div>
  );
}

function MouseGuide() {
  return (
    <div className="guide" aria-label="Мия, художница и проводник по сайту">
      <div className="guide-ear left" />
      <div className="guide-ear right" />
      <div className="guide-hair" />
      <div className="guide-face">
        <i />
        <i />
        <span />
      </div>
      <div className="guide-body"><span>♥</span></div>
      <div className="guide-tail" />
      <div className="pencil"><i /></div>
    </div>
  );
}

export default function App() {
  const [activeReview, setActiveReview] = useState(0);
  const [style, setStyle] = useState("Аниме");
  const [model, setModel] = useState("iPhone");
  const [faq, setFaq] = useState<number | null>(0);
  const [submitted, setSubmitted] = useState(false);

  const changeReview = (direction: number) => {
    setActiveReview((activeReview + direction + reviews.length) % reviews.length);
  };

  return (
    <main id="top">
      <header className="site-header">
        <button className="mouse-logo" onClick={() => scrollTo("top")} aria-label="Наверх">
          <span /><span /><i />
        </button>
        <nav aria-label="Навигация по сайту">
          {menu.map(([label, id], index) => (
            <button
              className={index === 0 ? "active" : ""}
              key={id}
              onClick={() => scrollTo(id)}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      <section className="hero-panel paper-panel">
        <div className="hero-copy">
          <span className="scribble-label">АРТ-МАСТЕРСКАЯ МИИ</span>
          <h1>Чехол с твоим<br /><em>любимым героем</em></h1>
          <p>
            Рисую персонажей из аниме, игр и комиксов вручную.
            Ты участвуешь в создании от первой идеи до последнего штриха.
          </p>
          {/*<button className="sketch-button orange" onClick={() => scrollTo("order")}>*/}
          {/*  начать квест <span>→</span>*/}
          {/*</button>*/}
        </div>
        <div className="hero-scene">
          <span className="doodle-star star-one">✦</span>
          <span className="doodle-star star-two">+</span>
          <CaseArt color="coral" symbol="★" />
          <MouseGuide />
          <div className="npc-note">
            <b>Привет, я Мия!</b>
            <span>Буду твоим проводником</span>
          </div>
        </div>
      </section>

      <section className="quest-menu" aria-label="Основные разделы">
        {quests.map((item) => (
          <div className="quest-row" key={item.label}>
            <button className={`quest-button ${item.color}`} onClick={() => scrollTo(item.target)}>
              {item.label}<span>↗</span>
            </button>
            <i className="connector" />
            <button className="quest-note" onClick={() => scrollTo(item.target)}>
              {item.text}
            </button>
          </div>
        ))}
      </section>

      <section className="portfolio section-block" id="portfolio">
        <div className="title-wrap">
          <span className="title-shadow" />
          <h2>Портфолио</h2>
        </div>
        <p className="section-intro">Три свежих артефакта из мастерской. Каждый существует в одном экземпляре.</p>
        <div className="portfolio-grid">
          {works.map((work, index) => (
            <article className="work-card" key={work.title}>
              <span className="work-index">0{index + 1}</span>
              <CaseArt color={work.color} symbol={work.symbol} />
              <div className="work-caption">
                <span>{work.type}</span>
                <h3>{work.title}</h3>
                <button aria-label={`Подробнее о работе ${work.title}`}>смотреть →</button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/*удалить*/}
      {/*<section className="split-section" id="prices">*/}
      {/*  <div className="price-copy">*/}
      {/*    <span className="mini-kicker">ПРАЙС-ЛИСТ</span>*/}
      {/*    <h2>Выбери уровень<br />детализации</h2>*/}
      {/*    <p>Точная стоимость зависит от модели телефона, количества героев и сложности фона.</p>*/}
      {/*  </div>*/}
      {/*  <div className="price-list">*/}
      {/*    {[*/}
      {/*      ["01", "Мини", "небольшой символ или питомец", "от 2 900 ₽"],*/}
      {/*      ["02", "Герой", "персонаж и простой фон", "от 4 900 ₽"],*/}
      {/*      ["03", "Команда", "2–3 героя и полный фон", "от 6 900 ₽"],*/}
      {/*    ].map(([number, title, text, price], index) => (*/}
      {/*      <article key={title}>*/}
      {/*        <span>{number}</span>*/}
      {/*        <div><h3>{title}</h3><p>{text}</p></div>*/}
      {/*        <strong>{price}</strong>*/}
      {/*        <button onClick={() => scrollTo("order")} aria-label={`Выбрать тариф ${title}`}>+</button>*/}
      {/*        {index === 1 && <i>популярно</i>}*/}
      {/*      </article>*/}
      {/*    ))}*/}
      {/*  </div>*/}
      {/*</section>*/}

      {/*будет на другой странице*/}
      {/*<section className="customizer paper-panel" id="customizer">*/}
      {/*  <div className="customizer-controls">*/}
      {/*    <span className="mini-kicker">КОНСТРУКТОР ИДЕИ</span>*/}
      {/*    <h2>Собери свой<br />будущий чехол</h2>*/}
      {/*    <label>*/}
      {/*      Вселенная*/}
      {/*      <span className="option-row">*/}
      {/*        {["Аниме", "Игра", "Комикс"].map((item) => (*/}
      {/*          <button className={style === item ? "selected" : ""} onClick={() => setStyle(item)} key={item}>{item}</button>*/}
      {/*        ))}*/}
      {/*      </span>*/}
      {/*    </label>*/}
      {/*    <label>*/}
      {/*      Телефон*/}
      {/*      <span className="option-row">*/}
      {/*        {["iPhone", "Samsung", "Другая"].map((item) => (*/}
      {/*          <button className={model === item ? "selected" : ""} onClick={() => setModel(item)} key={item}>{item}</button>*/}
      {/*        ))}*/}
      {/*      </span>*/}
      {/*    </label>*/}
      {/*    <button className="sketch-button blue" onClick={() => scrollTo("order")}>сохранить идею →</button>*/}
      {/*  </div>*/}
      {/*  <div className="customizer-preview">*/}
      {/*    <span className="preview-caption">{style} · {model}</span>*/}
      {/*    <CaseArt color={style === "Аниме" ? "mint" : style === "Игра" ? "coral" : "lilac"} symbol={style[0]} />*/}
      {/*    <span className="hand-note">пример настроения,<br />не финальный эскиз ↑</span>*/}
      {/*  </div>*/}
      {/*</section>*/}
      {/* удалить */}
      {/*<section className="timeline" id="tutorials">*/}
      {/*  <div className="timeline-heading">*/}
      {/*    <span className="mini-kicker">CO-OP РЕЖИМ</span>*/}
      {/*    <h2>Всё происходит<br />у тебя на глазах</h2>*/}
      {/*  </div>*/}
      {/*  <div className="timeline-steps">*/}
      {/*    {[*/}
      {/*      ["01", "Знакомство", "Обсуждаем героя и настроение"],*/}
      {/*      ["02", "Эскиз", "Ты вносишь правки и всё утверждаешь"],*/}
      {/*      ["03", "Роспись", "Я присылаю фото каждого этапа"],*/}
      {/*      ["04", "Финиш", "Покрываю лаком и отправляю"],*/}
      {/*    ].map(([num, title, text]) => (*/}
      {/*      <article key={num}><span>{num}</span><div><h3>{title}</h3><p>{text}</p></div></article>*/}
      {/*    ))}*/}
      {/*  </div>*/}
      {/*</section>*/}

      <section className="reviews paper-panel" id="reviews">
        <div className="title-wrap orange-title">
          <span className="title-shadow" />
          <h2>Отзывы</h2>
        </div>
        <div className="review-content">
          <button className="review-arrow" onClick={() => changeReview(-1)} aria-label="Предыдущий отзыв">←</button>
          <div className="review-text">
            <span>Имя: <b>{reviews[activeReview].name}</b></span>
            <span>Оценка: <b className="stars">{reviews[activeReview].score}</b></span>
            <p>Комментарий:<br />{reviews[activeReview].text}</p>
          </div>
          <div className="review-photo">
            <CaseArt color={reviews[activeReview].case} symbol="♥" />
          </div>
          <button className="review-arrow" onClick={() => changeReview(1)} aria-label="Следующий отзыв">→</button>
        </div>
        <div className="review-dots">
          {reviews.map((review, index) => (
            <button
              className={index === activeReview ? "active" : ""}
              onClick={() => setActiveReview(index)}
              aria-label={`Отзыв ${index + 1}`}
              key={review.name}
            />
          ))}
        </div>
      </section>
      {/*faq отдельной страницей */}
      {/*<section className="help-panel paper-panel" id="faq">*/}
      {/*  <div className="help-intro">*/}
      {/*    <span className="mini-kicker">ЕСТЬ ВОПРОС?</span>*/}
      {/*    <h2>Я рядом на любом этапе</h2>*/}
      {/*    <p>Не получается определиться с идеей, персонажем или моделью? Напиши — вместе всё придумаем.</p>*/}
      {/*    <div className="contact-links">*/}
      {/*      <a href="https://t.me/" target="_blank" rel="noreferrer">telegram</a>*/}
      {/*      <a href="https://vk.com/" target="_blank" rel="noreferrer">вконтакте</a>*/}
      {/*      <a href="mailto:hello@mousemade.art">почта</a>*/}
      {/*    </div>*/}
      {/*  </div>*/}
      {/*  <div className="faq-list">*/}
      {/*    {[*/}
      {/*      ["Сколько ждать?", "В среднем 10–14 дней после утверждения эскиза."],*/}
      {/*      ["Рисунок не сотрётся?", "Нет, его защищают несколько слоёв износостойкого лака."],*/}
      {/*      ["Можно свой чехол?", "Да, если он новый и подходит для росписи."],*/}
      {/*    ].map(([question, answer], index) => (*/}
      {/*      <article className={faq === index ? "open" : ""} key={question}>*/}
      {/*        <button onClick={() => setFaq(faq === index ? null : index)}>*/}
      {/*          {question}<span>{faq === index ? "−" : "+"}</span>*/}
      {/*        </button>*/}
      {/*        <p>{answer}</p>*/}
      {/*      </article>*/}
      {/*    ))}*/}
      {/*  </div>*/}
      {/*</section>*/}

      <section className="order paper-panel" id="order">
        <div>
          <span className="mini-kicker">НОВЫЙ КВЕСТ</span>
          <h2>{submitted ? "Заявка сохранена!" : "Для связи со мной"}</h2>
          <p>{submitted ? "Мия скоро напишет тебе для уточнения деталей." : "Оставь контакты и пару слов об идее. Я отвечу в течение дня."}</p>
        </div>
        {!submitted && (
          <form onSubmit={(event) => { event.preventDefault(); setSubmitted(true); }}>
            <label>Как тебя зовут?<input required name="name" placeholder="Твоё имя" /></label>
            <label>Куда написать?<input required name="contact" placeholder="@telegram или почта" /></label>
            <label>Твоя идея<textarea required name="idea" placeholder="Герой, модель телефона, пожелания..." /></label>
            <button className="sketch-button green" type="submit">отправить заявку →</button>
          </form>
        )}
        {submitted && <button className="sketch-button yellow" onClick={() => setSubmitted(false)}>создать ещё одну</button>}
      </section>

      {/*<section className="account-note" id="account">*/}
      {/*  <span>Личный кабинет появится после первого заказа — там будут эскизы и фото процесса.</span>*/}
      {/*</section>*/}

      <button className="back-top" onClick={() => scrollTo("top")}>↑ наверх</button>

      <footer>
        <span>MOUSEMADE · ручная роспись чехлов</span>
        <span>Сделано Мией и маленькой мышью · 2025</span>
      </footer>
    </main>
  );
}
