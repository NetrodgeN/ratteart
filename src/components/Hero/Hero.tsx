import Icon from "@/components/Icon/Icon";
import Mascot, { type MascotPose } from "@/components/Mascot/Mascot";
import "./Hero.css";

/** Справа в шапке — маскот с облачком или своя сцена (на главной — пробник красок) */
type HeroScene =
  | { mascot: MascotPose; bubble: React.ReactNode; scene?: never }
  | { scene: React.ReactNode; mascot?: never; bubble?: never };

/** Голубая «акварельная» шапка страницы: заголовок, текст, маскот и облачко с репликой */
export default function Hero({
  title,
  mascot,
  bubble,
  children,
  actions,
  scene,
  hideOnMobile = false,
}: HeroScene & {
  title: string;
  children: React.ReactNode;
  /** Главное действие страницы под текстом: кнопка и, по желанию, тихая ссылка рядом */
  actions?: React.ReactNode;
  /** Не показывать на телефоне (например, в конструкторе каждый пиксель экрана — под чехол) */
  hideOnMobile?: boolean;
}) {
  return (
    <section
      className={["hero", actions && "has-actions", hideOnMobile && "is-hidden-on-mobile"]
        .filter(Boolean)
        .join(" ")}>
      <div className="hero-copy">
        <h1>{title}</h1>
        {children}
        {actions && <div className="hero-actions">{actions}</div>}
      </div>
      <div className="hero-scene">
        {scene
          ?? (mascot && (
            <>
              <Mascot
                pose={mascot}
                preload
                className="hero-mascot"
              />
              <p className="hero-bubble">
                {bubble}
                <Icon
                  name="heart"
                  className="hero-bubble-heart"
                />
              </p>
            </>
          ))}
      </div>
    </section>
  );
}
