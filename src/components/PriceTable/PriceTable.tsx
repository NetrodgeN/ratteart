import Icon from "@/components/Icon/Icon";
import SectionTitle from "@/components/SectionTitle/SectionTitle";
import { formatPrice, type Level, type PriceRow } from "@/lib/content";
import "./PriceTable.css";

/** Прейскурант по уровням сложности и рукописная формула итоговой цены */
export default function PriceTable({ levels, rows }: { levels: Level[]; rows: PriceRow[] }) {
  return (
    <section
      className="price-table titled-panel"
      id="prices"
      aria-label="Цены">
      <SectionTitle>Цены</SectionTitle>
      <div className="price-table-body">
        <p className="price-table-formula">
          Итоговая цена = разработка эскиза (по желанию) + роспись + чехол + доставка
        </p>
        <div className="price-table-scroll">
          <table>
            <thead>
              <tr>
                <th
                  rowSpan={2}
                  colSpan={2}
                  className="price-table-corner">
                  Услуга
                </th>
                <th colSpan={3}>Уровень сложности</th>
              </tr>
              <tr>
                {levels.map((level) => (
                  <th key={level.id}>{level.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.title}>
                  <td className="price-icon">
                    <Icon
                      name={row.icon}
                      size={24}
                    />
                  </td>
                  <th scope="row">
                    {row.title}
                    <small>({row.note})</small>
                  </th>
                  {"prices" in row ? (
                    levels.map((level) => (
                      <td key={level.id}>{formatPrice(row.prices[level.id])}</td>
                    ))
                  ) : (
                    <td
                      colSpan={3}
                      className="price-text">
                      {row.text}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
