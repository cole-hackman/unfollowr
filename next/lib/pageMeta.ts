import type { Metadata } from "next";

export const SITE_URL = "https://www.unfollowr.app";
export const SITE_NAME = "Unfollowr";

type Image = { url: string; width: number; height: number; alt: string };

/** The share card every page uses unless it has its own image. The root layout uses it too. */
export const DEFAULT_SHARE_IMAGE: Image = {
  url: "/brand/og-image.png",
  width: 1200,
  height: 630,
  alt: "Unfollowr - Instagram Unfollowers Tracker",
};

type Options = {
  title: string;
  description: string;
  /** Path of the page, starting with "/". Used for the canonical and the share URL. */
  path: string;
  image?: Image;
  /** Set for posts: ISO date the post was published. */
  publishedTime?: string;
};

/** Title, description, canonical and matching share cards for one page. */
export function pageMeta({ title, description, path, image = DEFAULT_SHARE_IMAGE, publishedTime }: Options): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: "en_US",
      images: [image],
      ...(publishedTime ? { type: "article" as const, publishedTime } : { type: "website" as const }),
    },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

/** schema.org BlogPosting for a post under /blog. */
export function blogPostingSchema(post: { headline: string; path: string; image: string; published: string }) {
  const organization = { "@type": "Organization", name: SITE_NAME, url: SITE_URL };
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.headline,
    image: [`${SITE_URL}${post.image}`],
    datePublished: post.published,
    dateModified: post.published,
    mainEntityOfPage: `${SITE_URL}${post.path}`,
    author: organization,
    publisher: {
      ...organization,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/brand/icon-512.png` },
    },
  };
}
