import "./MouseGuide.css";

export default function MouseGuide() {
    return (
        <div className="guide" aria-label="Соня, художница и проводник по сайту">
            <div className="guide-ear left"/>
            <div className="guide-ear right"/>
            <div className="guide-hair"/>
            <div className="guide-face">
                <i/>
                <i/>
                <span/>
            </div>
            <div className="guide-body"><span>♥</span></div>
            <div className="guide-tail"/>
            <div className="pencil"><i/></div>
        </div>
    );
}
