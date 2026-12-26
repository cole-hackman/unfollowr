export const metadata = {
  metadataBase: new URL("https://www.unfollowr.app"),
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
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
    title: HOME_TITLE,
    description:
      "See who unfollows you on Instagram using your own data export. Unfollowr analyzes JSON/HTML offline\u2014no login, 100% private. Upload your Instagram export today.",
    url: "https://www.unfollowr.app",
    siteName: SITE_NAME,
    locale: "en_US",
    type: "website",
    images: [DEFAULT_SHARE_IMAGE]
  },
  twitter: {
    card: "summary_large_image",
    title: HOME_TITLE,
    description:
      "See who unfollows you on Instagram using your own data export. Unfollowr analyzes JSON/HTML offline\u2014no login, 100% private.",
    images: [DEFAULT_SHARE_IMAGE.url]
  },
  verification: {
    google: "O0MJUk7yjFtJMun5hsE-ZaV87yNPEAmidP6JjidrAY8"
  },
};

import "./globals.css";
import { DEFAULT_SHARE_IMAGE, HOME_DESCRIPTION, HOME_TITLE, SITE_NAME } from "@/lib/pageMeta";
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
        <link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt" />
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
        <AppChrome>{children}</AppChrome>
      </body>
    </html>
  );
}
