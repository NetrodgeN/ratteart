import Icon from "@/components/Icon/Icon";
import Mascot from "@/components/Mascot/Mascot";
import SectionTitle from "@/components/SectionTitle/SectionTitle";
import {formatPrice, type Level, type PriceRow} from "@/lib/content";
import "./PriceTable.css";

/** Таблица цен по уровням сложности и маскот с формулой итоговой цены */
export default function PriceTable({levels, rows}: { levels: Level[]; rows: PriceRow[] }) {
    return (
        <section className="price-table paper-panel titled-panel" id="prices" aria-label="Цены">
            <SectionTitle variant="navy">Цены</SectionTitle>
            <div className="price-table-body">
                <div className="price-table-scene">
                    <p className="price-table-bubble">
                        Итоговая цена = разработка эскиза (опционально) + роспись + чехол + доставка
                    </p>
                    <Mascot pose="painter" className="price-table-mascot"/>
                </div>
                <table>
                    <thead>
                    <tr>
                        <th rowSpan={2} colSpan={2} className="price-table-corner">Услуга</th>
                        <th colSpan={3}>Уровень сложности</th>
                    </tr>
                    <tr>
                        {levels.map((level) => (
                            <th key={level.id} className={`level--${level.id}`}>
                                <span className="price-level">{level.label}</span>
                            </th>
                        ))}
                    </tr>
                    </thead>
                    <tbody>
                    {rows.map((row) => (
                        <tr key={row.title}>
                            <td className="price-icon"><Icon name={row.icon} size={24}/></td>
                            <th scope="row">
                                {row.title}
                                <small>({row.note})</small>
                            </th>
                            {"prices" in row
                                ? levels.map((level) => <td key={level.id}>{formatPrice(row.prices[level.id])}</td>)
                                : <td colSpan={3} className="price-text">{row.text}</td>}
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
