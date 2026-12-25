type Props = {
  /** File name under /public/blog without its extension. */
  name: string;
  alt: string;
  /** Pixel size of the original JPEG; the full-width WebP has the same width. */
  width: number;
  height: number;
  /** The image at the top of the post: load it first. */
  priority?: boolean;
};

// The export has no image optimizer, so the two WebP widths are committed next to each JPEG.
export function BlogImage({ name, alt, width, height, priority = false }: Props) {
  return (
    <picture className="not-prose">
      <source
        type="image/webp"
        srcSet={`/blog/${name}-768.webp 768w, /blog/${name}-${width}.webp ${width}w`}
        sizes="(min-width: 48rem) 45rem, calc(100vw - 3rem)"
      />
      <img
        src={`/blog/${name}.jpeg`}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        className="w-full h-auto object-cover"
      />
    </picture>
  );
}
