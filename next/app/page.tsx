import { HomeClient } from "@/components/HomeClient";
import { JsonLd } from "@/components/JsonLd";
import { SEOIntro } from "@/components/SEOIntro";
import { HOME_FAQ, faqPageSchema } from "@/lib/faq";
import { HOME_DESCRIPTION, HOME_TITLE, ORGANIZATION_ID, ORGANIZATION_SCHEMA, SITE_URL, WEBSITE_ID, WEBSITE_SCHEMA, pageMeta } from "@/lib/pageMeta";

export const metadata = pageMeta({ title: HOME_TITLE, description: HOME_DESCRIPTION, path: "/" });

const webPageSchema = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": `${SITE_URL}/#webpage`,
  url: SITE_URL,
  name: HOME_TITLE,
  description: HOME_DESCRIPTION,
  inLanguage: "en",
  isPartOf: { "@id": WEBSITE_ID },
};

const webApplicationSchema = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Unfollowr",
  url: SITE_URL,
  description:
    "Instagram unfollowers tracker that analyzes your Instagram data export locally in your browser to show who doesn't follow you back. No login, private, and runs entirely in-browser.",
  applicationCategory: "UtilitiesApplication",
  operatingSystem: "All",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  featureList: [
    "Local processing in the browser",
    "Upload Instagram export (ZIP, JSON or HTML)",
    "Instant results",
    "Non-followers, fans and mutuals",
  ],
  provider: { "@id": ORGANIZATION_ID },
};

export default function Home() {
  return (
    <main>
      <JsonLd data={ORGANIZATION_SCHEMA} />
      <JsonLd data={WEBSITE_SCHEMA} />
      <JsonLd data={webPageSchema} />
      <JsonLd data={webApplicationSchema} />
      <JsonLd data={faqPageSchema(HOME_FAQ)} />
      <HomeClient seoIntro={<SEOIntro />} />
    </main>
  );
}
