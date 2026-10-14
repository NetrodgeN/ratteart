import CaseArt from "@/components/CaseArt/CaseArt";
import MouseGuide from "@/components/MouseGuide/MouseGuide";
import "./Hero.css";

export default function Hero() {
    return (
        <section className="hero-panel paper-panel">
            <div className="hero-copy">
                <span className="scribble-label">АРТ-МАСТЕРСКАЯ МИИ</span>
                <h1>Чехол с твоим<br/><em>любимым героем</em></h1>
                <p>
                    Рисую персонажей из аниме, игр и комиксов вручную.
                    Ты участвуешь в создании от первой идеи до последнего штриха.
                </p>
                {/*<SketchButton color="orange" onClick={() => scrollTo("order")}>*/}
                {/*  начать квест <span>→</span>*/}
                {/*</SketchButton>*/}
            </div>
            <div className="hero-scene">
                <span className="doodle-star star-one">✦</span>
                <span className="doodle-star star-two">+</span>
                <CaseArt color="coral" symbol="★"/>
                <MouseGuide/>
                <div className="npc-note">
                    <b>Привет, я Мия!</b>
                    <span>Буду твоим проводником</span>
                </div>
            </div>
        </section>
    );
}
