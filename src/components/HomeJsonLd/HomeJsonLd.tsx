import { asset } from "@/lib/asset";
import { TELEGRAM_USERNAME } from "@/lib/contacts";
import serializeJsonLd from "@/lib/jsonLd";
import { SITE_NAME } from "@/lib/siteName";
import siteUrl from "@/lib/siteUrl";

/** Разметка главной для поисковиков: кто это и как называется сайт. Других типов на сайте нет
    намеренно (ни Product, ни FAQ, ни LocalBusiness), данных оператора здесь тоже нет.
    Только на сервере и на запрос: SITE_URL при сборке нет */
export default function HomeJsonLd() {
  const url = siteUrl(asset("/"));
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: SITE_NAME,
        url,
        logo: siteUrl(asset("/mascot/avatar.png")),
        sameAs: [`https://t.me/${TELEGRAM_USERNAME}`],
      },
      { "@type": "WebSite", name: SITE_NAME, url },
    ],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
