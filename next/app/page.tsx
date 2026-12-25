import { HomeClient } from "@/components/HomeClient";
import { JsonLd } from "@/components/JsonLd";
import { SEOIntro } from "@/components/SEOIntro";
import { HOME_FAQ, faqPageSchema } from "@/lib/faq";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Instagram Unfollowers Tracker — Free, No Login | Unfollowr",
  description: "See who unfollows you on Instagram using your own data export. Unfollowr analyzes JSON/HTML offline—no login, 100% private. Upload your Instagram export today.",
  alternates: { canonical: "/" },
};

const webPageSchema = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": "https://www.unfollowr.app",
  url: "https://www.unfollowr.app",
  name: "Instagram Unfollowers Tracker \u2014 Free, No Login | Unfollowr",
  inLanguage: "en",
  description: "See who unfollowed you on Instagram using your data export. Free, no login, private, processed locally.",
  mainEntityOfPage: {
    "@id": "https://www.unfollowr.app",
    "@type": "WebPage",
  },
};

export default function Home() {
  return (
    <main>
      <JsonLd data={webPageSchema} />
      <JsonLd data={faqPageSchema(HOME_FAQ)} />
      <HomeClient seoIntro={<SEOIntro />} />
    </main>
  );
}
