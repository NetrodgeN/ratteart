import Icon from "@/components/Icon/Icon";
import SectionTitle from "@/components/SectionTitle/SectionTitle";
import type {FaqTopic} from "@/lib/content";
import "./FaqList.css";

/** Вопросы по темам: слева оглавление, справа раскрывающиеся вопросы (нативный details, без JS) */
export default function FaqList({topics}: { topics: FaqTopic[] }) {
    return (
        <div className="faq-page">
            <nav className="faq-topics paper-panel" aria-label="Темы вопросов">
                {topics.map((topic) => (
                    <a key={topic.id} href={`#${topic.id}`}>
                        {topic.title}
                        <span className="faq-topics-count">{topic.questions.length}</span>
                    </a>
                ))}
            </nav>
            <div className="faq-groups">
                {topics.map((topic) => (
                    <section key={topic.id} id={topic.id} className="faq-group paper-panel titled-panel"
                             aria-label={topic.title}>
                        <SectionTitle variant="navy">{topic.title}</SectionTitle>
                        {topic.questions.map(({question, answer}) => (
                            <details key={question} className="faq-item">
                                <summary>
                                    <span className="faq-mark" aria-hidden="true">?</span>
                                    <span className="faq-question">{question}</span>
                                    <Icon name="plus" className="faq-toggle"/>
                                </summary>
                                <p className="faq-answer">{answer}</p>
                            </details>
                        ))}
                    </section>
                ))}
            </div>
        </div>
    );
}
