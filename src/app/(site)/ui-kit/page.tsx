import type { Metadata } from "next";
import Button, { buttonColors } from "@/components/Button/Button";
import PageLayout from "@/components/PageLayout/PageLayout";
import "./ui-kit.css";

export const metadata: Metadata = {
  title: "UI-kit · Кастомные чехлы",
};

export default function UiKit() {
  return (
    <PageLayout end="none">
      <div className="ui-kit">
        <h1>UI-kit</h1>

        <section>
          <h2>Button · цвета</h2>
          <div className="ui-kit-row">
            {buttonColors.map((color) => (
              <Button
                key={color}
                color={color}>
                {color}
              </Button>
            ))}
          </div>
        </section>

        <section>
          <h2>Button · размеры</h2>
          <div className="ui-kit-row">
            <Button size="sm">small</Button>
            <Button size="md">medium</Button>
            <Button size="lg">large</Button>
            <Button
              size="icon"
              aria-label="Иконка">
              ♥
            </Button>
          </div>
        </section>

        <section>
          <h2>Button · иконки и состояния</h2>
          <div className="ui-kit-row">
            <Button
              color="green"
              iconEnd="→">
              отправить заявку
            </Button>
            <Button
              color="orange"
              iconStart="↑">
              наверх
            </Button>
            <Button
              color="blue"
              disabled>
              disabled
            </Button>
          </div>
          <div className="ui-kit-row narrow">
            <Button
              color="pink"
              fullWidth>
              fullWidth
            </Button>
          </div>
        </section>

        <section>
          <h2>Button · все сочетания</h2>
          {buttonColors.map((color) => (
            <div
              className="ui-kit-row"
              key={color}>
              <Button
                color={color}
                size="sm">
                Лавка
              </Button>
              <Button color={color}>Лавка</Button>
              <Button
                color={color}
                size="lg">
                Лавка
              </Button>
              <Button
                color={color}
                size="icon"
                aria-label="Далее">
                →
              </Button>
            </div>
          ))}
        </section>
      </div>
    </PageLayout>
  );
}
