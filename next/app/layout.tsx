export const metadata = {
  metadataBase: new URL("https://www.unfollowr.app"),
  title: "Instagram Unfollowers Tracker — Free, No Login | Unfollowr",
  description:
    "See who unfollows you on Instagram using your own data export. Unfollowr analyzes JSON/HTML offline\u2014no login, 100% private. Upload your Instagram export today.",
  keywords: [
    "instagram unfollowers",
    "who unfollowed me instagram",
    "instagram unfollower tracker",
    "check who unfollowed you instagram",
    "who doesn't follow me back instagram",
    "instagram follower tracker",
    "unfollowers checker no login",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large" as const,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: "Instagram Unfollowers Tracker — Free, No Login | Unfollowr",
    description:
      "See who unfollows you on Instagram using your own data export. Unfollowr analyzes JSON/HTML offline\u2014no login, 100% private. Upload your Instagram export today.",
    url: "https://www.unfollowr.app",
    siteName: "Unfollowr",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/brand/og-image.png",
        width: 1200,
        height: 630,
        alt: "Unfollowr - Instagram Unfollowers Tracker"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Instagram Unfollowers Tracker — Free, No Login | Unfollowr",
    description:
      "See who unfollows you on Instagram using your own data export. Unfollowr analyzes JSON/HTML offline\u2014no login, 100% private.",
    images: ["/brand/og-image.png"]
  },
  verification: {
    google: "O0MJUk7yjFtJMun5hsE-ZaV87yNPEAmidP6JjidrAY8"
  },
};

import "./globals.css";
import { JsonLd } from "@/components/JsonLd";
import { AppChrome } from "@/components/AppChrome";
import { PageViewTracker } from "@/components/PageViewTracker";
import { WebVitalsReporter } from "@/components/WebVitalsReporter";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="antialiased">
      <head>
        <link rel="icon" href="/brand/mark.svg" type="image/svg+xml" />
        <link rel="icon" href="/brand/icon-192.png" type="image/png" sizes="192x192" />
        <link rel="apple-touch-icon" href="/brand/apple-touch-icon.png" />
        <link
          rel="preconnect"
          href="https://fonts.googleapis.com"
        />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[color:var(--bg)] text-[color:var(--text)]">
        <PageViewTracker />
        <WebVitalsReporter />
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "Unfollowr",
            url: "https://www.unfollowr.app",
            description: "Instagram unfollowers tracker that analyzes your Instagram data export locally in your browser to show who doesn't follow you back. No login, private, and runs entirely in-browser.",
            applicationCategory: "Utilities",
            operatingSystem: "All",
            featureList: [
              "Local processing in the browser",
              "Upload Instagram export (JSON or HTML)",
              "Instant results",
              "Smart analysis and categorization"
            ],
            provider: {
              "@type": "Organization",
              name: "Unfollowr",
              url: "https://www.unfollowr.app"
            }
          }}
        />
        <AppChrome>{children}</AppChrome>
      </body>
    </html>
  );
}
