import "./Timeline.css";

const steps = [
    ["01", "Знакомство", "Обсуждаем героя и настроение"],
    ["02", "Эскиз", "Ты вносишь правки и всё утверждаешь"],
    ["03", "Роспись", "Я присылаю фото каждого этапа"],
    ["04", "Финиш", "Покрываю лаком и отправляю"],
];

export default function Timeline() {
    return (
        <section className="timeline" id="tutorials">
            <div className="timeline-heading">
                <span className="mini-kicker">CO-OP РЕЖИМ</span>
                <h2>Всё происходит<br/>у тебя на глазах</h2>
            </div>
            <div className="timeline-steps">
                {steps.map(([num, title, text]) => (
                    <article key={num}><span>{num}</span>
                        <div><h3>{title}</h3><p>{text}</p></div>
                    </article>
                ))}
            </div>
        </section>
    );
}
