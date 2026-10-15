import Icon from "@/components/Icon/Icon";
import Mascot, {type MascotPose} from "@/components/Mascot/Mascot";
import "./Hero.css";

/** Голубая «акварельная» шапка страницы: заголовок, текст, маскот и облачко с репликой */
export default function Hero({title, mascot, bubble, children}: {
    title: string;
    mascot: MascotPose;
    bubble: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <section className="hero">
            <div className="hero-copy">
                <h1>{title}</h1>
                {children}
            </div>
            <div className="hero-scene">
                <Mascot pose={mascot} preload className="hero-mascot"/>
                <p className="hero-bubble">
                    {bubble}
                    <Icon name="heart" className="hero-bubble-heart"/>
                </p>
            </div>
        </section>
    );
}
