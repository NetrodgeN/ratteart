"use client";

import Image, { type ImageProps } from "next/image";
import Skeleton from "@/components/Skeleton/Skeleton";
import { useImageLoading } from "@/lib/useImageLoading";

type SkeletonImageProps = Omit<ImageProps, "src" | "fill" | "ref"> & { src: string };

/** Фото сайта: заполняет родителя (ему нужны position и размеры), а пока грузится, под ним скелетон.
    Само фото не прячем: оно видно и без JavaScript, а LCP не ждёт гидратации.
    key — чтобы другое фото на том же месте грузилось со скелетоном, а не поверх прежнего */
export default function SkeletonImage(props: SkeletonImageProps) {
  return (
    <LoadingImage
      key={props.src}
      {...props}
    />
  );
}

function LoadingImage({ alt, ...props }: SkeletonImageProps) {
  const { ref, loading } = useImageLoading();
  return (
    <>
      {loading && <Skeleton />}
      <Image
        {...props}
        ref={ref}
        alt={alt}
        fill
      />
    </>
  );
}
