import type { CSSProperties } from "react";

export interface PictureProps {
  /** Media stem in public/media, e.g. "k5". */
  name: string;
  alt: string;
  /** Large and small widths that exist for this stem. */
  sizes?: [number, number];
  /** Also offer the 9:16 crop (`<stem>_m`) below 768 px. */
  mobileCrop?: boolean;
  className?: string;
  imgClassName?: string;
  style?: CSSProperties;
  priority?: boolean;
  width?: number;
  height?: number;
  sizesAttr?: string;
}

/** AVIF with WebP fallback at two widths (§12 "Export"). */
function Picture({
  name,
  alt,
  sizes = [1920, 960],
  mobileCrop = false,
  className,
  imgClassName,
  style,
  priority = false,
  width = 1920,
  height = 1072,
  sizesAttr = "100vw",
}: PictureProps) {
  const [lg, sm] = sizes;
  const set = (ext: string) => `/media/${name}_${sm}.${ext} ${sm}w, /media/${name}_${lg}.${ext} ${lg}w`;
  return (
    <picture className={className} style={style}>
      {mobileCrop ? (
        <>
          <source media="(max-width: 767px)" type="image/avif" srcSet={`/media/${name}_m.avif`} />
          <source media="(max-width: 767px)" type="image/webp" srcSet={`/media/${name}_m.webp`} />
        </>
      ) : null}
      <source type="image/avif" srcSet={set("avif")} sizes={sizesAttr} />
      <img
        src={`/media/${name}_${lg}.webp`}
        srcSet={set("webp")}
        sizes={sizesAttr}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={imgClassName}
      />
    </picture>
  );
}

export default Picture;
