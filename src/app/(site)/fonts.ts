import {Neucha, Nunito} from "next/font/google";

/* Шрифты сайта — общие для layout сайта и глобальной страницы 404 */

const neucha = Neucha({
    weight: "400",
    subsets: ["latin", "cyrillic"],
    variable: "--font-neucha",
});

const nunito = Nunito({
    weight: ["500", "600", "700", "800"],
    subsets: ["latin", "cyrillic"],
    variable: "--font-nunito",
});

/** Классы для <html>: объявляют переменные --font-neucha и --font-nunito */
export const fontVariables = `${neucha.variable} ${nunito.variable}`;
