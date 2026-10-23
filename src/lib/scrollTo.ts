export function scrollTo(id: string) {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(id)?.scrollIntoView({behavior: reduceMotion ? "auto" : "smooth"});
}
