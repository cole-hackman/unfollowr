import type { Metadata } from "next";

export const SITE_URL = "https://www.unfollowr.app";
export const SITE_NAME = "Unfollowr";

export const HOME_TITLE = "Instagram Unfollowers Tracker — Free, No Login | Unfollowr";
export const HOME_DESCRIPTION =
  "See who doesn't follow you back on Instagram from your own data export. Free, no login, and your lists are never uploaded.";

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

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

export const ORGANIZATION_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: SITE_NAME,
  url: SITE_URL,
  logo: `${SITE_URL}/brand/icon-512.png`,
  email: "hello@unfollowr.app",
};

export const WEBSITE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": WEBSITE_ID,
  name: SITE_NAME,
  url: SITE_URL,
  inLanguage: "en",
  publisher: { "@id": ORGANIZATION_ID },
};

const BREADCRUMB_NAMES: Record<string, string> = {
  "/guides": "Guides",
  "/guides/how-to-see-who-doesnt-follow-you-instagram": "How to see who doesn't follow you back",
  "/guides/instagram-unfollower-tools-safe": "Are unfollower tools safe?",
  "/guides/download-instagram-followers-data": "Download your followers data",
  "/blog": "Blog",
  "/blog/instagram-data-analysis-track-unfollows-securely": "Track unfollows securely",
  "/blog/instagram-celebrity-followers-value-myths-impact": "Celebrity followers",
  "/privacy": "Privacy Policy",
  "/terms": "Terms of Service",
};

/** schema.org BreadcrumbList from the path: Home, then each level down to the page. */
export function breadcrumbSchema(path: string) {
  const parts = path.split("/").filter(Boolean);
  const levels = parts.map((_, i) => `/${parts.slice(0, i + 1).join("/")}`);
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      ...levels.map((level, i) => {
        const name = BREADCRUMB_NAMES[level];
        if (!name) throw new Error(`No breadcrumb name for ${level} in lib/pageMeta.ts`);
        return { "@type": "ListItem", position: i + 2, name, item: `${SITE_URL}${level}` };
      }),
    ],
  };
}

/** schema.org BlogPosting for a post under /blog. */
export function blogPostingSchema(post: {
  headline: string;
  description: string;
  path: string;
  image: string;
  published: string;
  /** Day the text last changed; keep it the same as in app/sitemap.ts. */
  modified: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.headline,
    description: post.description,
    image: [`${SITE_URL}${post.image}`],
    datePublished: post.published,
    dateModified: post.modified,
    mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE_URL}${post.path}` },
    author: { "@type": "Organization", "@id": ORGANIZATION_ID, name: SITE_NAME, url: SITE_URL },
    publisher: { "@id": ORGANIZATION_ID },
  };
}
