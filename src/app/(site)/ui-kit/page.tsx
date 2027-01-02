import type { Metadata } from "next";
import Button, { buttonColors, buttonSizes } from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import Skeleton from "@/components/Skeleton/Skeleton";
import Spinner from "@/components/Spinner/Spinner";
import "./ui-kit.css";

export const metadata: Metadata = {
  title: "UI-kit · Роспись чехла для телефона",
};

const colorNotes: Record<(typeof buttonColors)[number], string> = {
  ink: "главное действие экрана, одна на экран",
  line: "всё остальное, вид по умолчанию",
};

export default function UiKit() {
  return (
    <>
      <div className="ui-kit">
        <h1>UI-kit</h1>

        <section>
          <h2>Button · виды</h2>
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
                size="lg"
                iconEnd={<Icon name="arrowRight" />}>
                Лавка
              </Button>
              <Button
                color={color}
                size="icon"
                aria-label="Далее">
                <Icon name="arrowRight" />
              </Button>
              <span className="ui-kit-note">
                <b>{color}</b> — {colorNotes[color]}
              </span>
            </div>
          ))}
        </section>

        <section>
          <h2>Button · на тёмном</h2>
          <div className="ui-kit-dark on-ink">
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
                  size="lg"
                  iconEnd={<Icon name="arrowRight" />}>
                  Лавка
                </Button>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2>Button · размеры</h2>
          <div className="ui-kit-row">
            {buttonSizes
              .filter((size) => size !== "icon")
              .map((size) => (
                <Button
                  key={size}
                  size={size}>
                  {size}
                </Button>
              ))}
          </div>
        </section>

        <section>
          <h2>Button · состояния</h2>
          <div className="ui-kit-row">
            <Button
              color="ink"
              disabled>
              disabled
            </Button>
            <Button disabled>disabled</Button>
          </div>
          <div className="ui-kit-row narrow">
            <Button
              color="ink"
              fullWidth>
              fullWidth
            </Button>
          </div>
        </section>

        <section>
          <h2>Загрузка</h2>
          <div className="ui-kit-row">
            <Spinner label="Пример загрузки" />
            <span className="ui-kit-note">
              <b>Spinner</b> — одно крупное фото или действие
            </span>
          </div>
          <div className="ui-kit-row">
            <span className="ui-kit-skeleton">
              <Skeleton />
            </span>
            <span className="ui-kit-note">
              <b>Skeleton</b> — место под фото, пока оно грузится (SkeletonImage)
            </span>
          </div>
        </section>
      </div>
    </>
  );
}
