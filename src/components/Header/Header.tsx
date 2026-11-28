"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import Mascot from "@/components/Mascot/Mascot";
import { scrollTo } from "@/lib/scrollTo";
import "./Header.css";

/** Отдельные страницы — путь, секции главной — "/#id". Без href — раздел ещё не готов.
    «Главной» нет — туда ведёт логотип. Заказ — не пункт меню, а кнопка рядом (.header-order) */
const menu: { label: string; href?: string }[] = [
  { label: "Портфолио", href: "/portfolio" },
  { label: "Цены", href: "/prices" },
  /** После создания страницы Отзывы вернём переход */
  // {label: "Отзывы", href: "/#reviews"},
  { label: "Лавка", href: "/shop" },
  { label: "Конструктор", href: "/constructor" },
  { label: "Вопросы", href: "/faq" },
];

export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  // Закрываем выпадающее меню при любом переходе на другую страницу (ссылка, «Назад»/«Вперёд»)
  const [shownPath, setShownPath] = useState(pathname);
  if (pathname !== shownPath) {
    setShownPath(pathname);
    setOpen(false);
  }

  // ...и при нажатии за пределами шапки
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // На той же странице плавно прокручиваем к секции, иначе — обычный переход по ссылке
  const handleClick = (href: string) => (event: React.MouseEvent<HTMLAnchorElement>) => {
    setOpen(false);
    const [path, hash] = href.split("#");
    if (path === pathname) {
      event.preventDefault();
      scrollTo(hash ?? "top");
    }
  };

  const links = menu.map(({ label, href }) =>
    href ? (
      <Link
        key={label}
        href={href}
        aria-current={pathname === href ? "page" : undefined}
        onClick={handleClick(href)}>
        {label}
      </Link>
    ) : (
      <span
        key={label}
        className="is-soon"
        title="Скоро">
        {label}
      </span>
    ),
  );

  return (
    <header
      className="site-header"
      ref={headerRef}>
      <Link
        href="/"
        className="header-logo"
        onClick={handleClick("/")}
        aria-label="На главную">
        <Mascot
          pose="avatar"
          className="header-avatar"
          preload
        />
      </Link>
      <nav
        className="header-nav"
        aria-label="Навигация по сайту">
        {links}
      </nav>
      {/* Главное действие сайта видно в шапке на любой ширине, и на телефоне тоже — не только в бургере.
          Исключение — главная на телефоне: там своя кнопка в hero, а ниже — плашка StickyOrder */}
      <Button
        color="green"
        size="sm"
        href="/order"
        className={pathname === "/" ? "header-order is-home" : "header-order"}
        iconStart={<Icon name="brush" />}>
        Заказать роспись
      </Button>
      <button
        type="button"
        className="header-burger"
        aria-label={open ? "Закрыть меню" : "Открыть меню"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}>
        <Icon
          name="menu"
          size={22}
        />
      </button>
      {open && (
        <nav
          className="header-dropdown"
          aria-label="Меню">
          {links}
        </nav>
      )}
    </header>
  );
}
