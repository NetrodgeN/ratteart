import Icon from "@/components/Icon/Icon";
import "./FaqItem.css";

/** Вопрос с раскрывающимся ответом — на странице /faq и в блоке «Вопросы» на главной */
export default function FaqItem({ question, answer }: { question: string; answer: string }) {
  return (
    <details className="faq-item">
      <summary>
        <span className="faq-question">{question}</span>
        <Icon
          name="plus"
          className="faq-toggle"
        />
      </summary>
      <p className="faq-answer">{answer}</p>
    </details>
  );
}
