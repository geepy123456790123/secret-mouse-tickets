import Image from "next/image";

export function GuideImage({ slug, alt, priority = false }: { slug: string; alt: string; priority?: boolean }) {
  return (
    <picture className="guide-artwork">
      <source media="(max-width: 640px)" srcSet={`/images/guides/${slug}-640.webp`} />
      <Image src={`/images/guides/${slug}.webp`} alt={alt} width={1536} height={1024} unoptimized priority={priority} />
    </picture>
  );
}
