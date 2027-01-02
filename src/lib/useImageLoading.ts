"use client";

import { useCallback, useState } from "react";

/** Грузится ли картинка: ref — для <Image>, loading — true, пока она не загрузилась или не упала с ошибкой.
    Слушаем сам <img>, а не onLoad и onError у <Image>: из-за onError Next при гидратации запрашивает
    картинку заново. Загруженное (или упавшее) до гидратации видно по complete.
    Состояние — на один <img>: для другой картинки нужен новый компонент (key={src}) */
export function useImageLoading() {
  const [loading, setLoading] = useState(true);

  const ref = useCallback((image: HTMLImageElement | null) => {
    if (!image) return;
    const finish = () => setLoading(false);
    if (image.complete) finish();
    image.addEventListener("load", finish);
    image.addEventListener("error", finish);
    return () => {
      image.removeEventListener("load", finish);
      image.removeEventListener("error", finish);
    };
  }, []);

  return { ref, loading };
}
