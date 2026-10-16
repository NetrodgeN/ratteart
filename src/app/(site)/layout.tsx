import type {Metadata} from "next";
import {Neucha, Nunito} from "next/font/google";
import "./globals.css";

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

export const metadata: Metadata = {
    title: "Кастомные чехлы",
};

export default function RootLayout({children}: { children: React.ReactNode }) {
    return (
        <html lang="ru" data-scroll-behavior="smooth" className={`${neucha.variable} ${nunito.variable}`}>
        <body>{children}</body>
        </html>
    );
}
