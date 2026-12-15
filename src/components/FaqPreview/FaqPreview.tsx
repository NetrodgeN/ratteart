import Button from "@/components/Button/Button";
import FaqItem from "@/components/FaqItem/FaqItem";
import Icon from "@/components/Icon/Icon";
import type { FaqTopic } from "@/lib/content";
import "./FaqPreview.css";

/** Сколько вопросов показать на главной: первые по порядку из админки */
const COUNT = 3;

/** Первые вопросы FAQ на главной и переход ко всем вопросам на /faq */
export default function FaqPreview({ topics }: { topics: FaqTopic[] }) {
  const questions = topics.flatMap((topic) => topic.questions).slice(0, COUNT);
  return (
    <div className="faq-preview">
      <div>
        {questions.map(({ question, answer }) => (
          <FaqItem
            key={question}
            question={question}
            answer={answer}
          />
        ))}
      </div>
      <Button
        color="line"
        size="lg"
        href="/faq"
        iconEnd={<Icon name="arrowRight" />}>
        Все вопросы
      </Button>
    </div>
  );
}
