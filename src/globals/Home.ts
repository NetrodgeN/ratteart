import type { GlobalConfig } from "payload";
import { isLoggedIn } from "../access";
import { mosaicField } from "../fields/mosaicField";
import { HOME_MOSAIC } from "../lib/mosaic";
import { withLivePreview } from "./livePreview";

/** Главная страница: какие работы стоят в ячейках мозаики «Работы» */
export const Home: GlobalConfig = withLivePreview("/", {
  slug: "home",
  label: "Главная",
  admin: { group: "Страницы" },
  // Чтение задаёт withLivePreview: черновик — только после входа
  access: { update: isLoggedIn },
  fields: [mosaicField({ name: "showcase", label: "Работы на главной", layouts: HOME_MOSAIC })],
});
