import Icon from "@/components/Icon/Icon";
import Mascot, {type MascotPose} from "@/components/Mascot/Mascot";
import "./MascotBanner.css";

/** Лавандовая плашка с маскотом, текстом и кнопкой.
    inline — кнопка справа от текста (портфолио), иначе под текстом (главная). note — рукописная приписка справа */
export default function MascotBanner({mascot, action, note, inline = false, children}: {
    mascot: MascotPose;
    action: React.ReactNode;
    note?: React.ReactNode;
    inline?: boolean;
    children: React.ReactNode;
}) {
    return (
        <section className={inline ? "mascot-banner mascot-banner--inline" : "mascot-banner"}>
            <Mascot pose={mascot} className="mascot-banner-mascot"/>
            <div className="mascot-banner-body">
                <div className="mascot-banner-text">{children}</div>
                <div className="mascot-banner-action">{action}</div>
            </div>
            {note && (
                <p className="mascot-banner-note">
                    {note}
                    <Icon name="heart"/>
                </p>
            )}
        </section>
    );
}
