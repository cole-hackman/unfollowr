import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema, pageMeta } from "@/lib/pageMeta";

export const metadata = pageMeta({
  title: "Privacy Policy: What We Collect | Unfollowr",
  description: "Your Instagram export is processed in your browser and never uploaded. See which usage data Unfollowr records, and why it does.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <JsonLd data={breadcrumbSchema("/privacy")} />
      <h1 className="mb-2 text-3xl font-bold text-[#0F172A]">Privacy Policy</h1>
      <p className="mb-6 text-sm text-[#475569]">Last updated: December 24, 2026</p>
      <section className="mb-6">
        <h2 className="mb-2 text-xl font-semibold text-[#0F172A]">Local-first processing</h2>
        <p className="text-[#475569]">Your Instagram export files are processed directly in your browser. Neither the files nor the usernames in them are uploaded to our servers. We do record visits and result totals, such as how many accounts don&apos;t follow you back. The full list is below.</p>
      </section>
      <section className="mb-6">
        <h2 className="mb-2 text-xl font-semibold text-[#0F172A]">What stays in your browser</h2>
        <p className="text-[#475569]">To show who unfollowed you since your last visit, Unfollowr saves a list of your followers&apos; usernames in your browser&apos;s local storage, along with the accounts you mark as unfollowed or keep. This stays on your device and is never sent to us, but anyone who uses the same browser profile can see it. You can delete the saved follower list from the results page, or clear all of it by clearing this site&apos;s data in your browser.</p>
      </section>
      <section className="mb-6">
        <h2 className="mb-2 text-xl font-semibold text-[#0F172A]">Usage data we collect</h2>
        <p className="mb-2 text-[#475569]">We record how the site is used so we can count visits, find errors and see what is slow. Each record can include:</p>
        <ul className="mb-2 list-disc space-y-1 pl-6 text-[#475569]">
          <li>the page you opened, the site that linked you here, your time zone and language, and your type of browser, operating system and device</li>
          <li>for an analysis: totals only (accounts you follow, non-followers, fans and mutuals), the number, size and format of the files, how long it took, and the type of error if it failed</li>
          <li>page speed measurements</li>
          <li>a random ID, stored in a cookie for 30 days, that links visits from the same browser</li>
          <li>a hash (scrambled form) of your IP address. We do not save the IP address itself with these records</li>
        </ul>
        <p className="text-[#475569]">Apart from those totals, nothing from inside your files is recorded, and usernames never are. The random ID and the hash can still single out a browser or connection, so we do not call this data anonymous. We do not use it for advertising. You can delete or block the cookie in your browser settings, and the site will still work. That does not remove records already made.</p>
      </section>
      <section className="mb-6">
        <h2 className="mb-2 text-xl font-semibold text-[#0F172A]">Services we rely on</h2>
        <p className="text-[#475569]">Microsoft Azure hosts this site and our server, and Neon hosts the database that stores usage records. The font on this site loads from Google Fonts. Like any web service, Azure and Google receive your IP address and browser details when your browser contacts them, and may keep them in request logs.</p>
      </section>
      <section className="mb-6">
        <h2 className="mb-2 text-xl font-semibold text-[#0F172A]">AI usage</h2>
        <p className="text-[#475569]">The site does not send your files, usernames or results to any AI service.</p>
      </section>
      <section className="mb-6">
        <h2 className="mb-2 text-xl font-semibold text-[#0F172A]">Data retention</h2>
        <p className="text-[#475569]">We never receive your export files, so we have none to keep. We keep usage records with no set deletion date. Older records also hold the full address of the linking page and the browser&apos;s full identification string (user agent), and a cookie set before we shortened it can last up to one year.</p>
      </section>
      <section>
        <h2 className="mb-2 text-xl font-semibold text-[#0F172A]">Contact</h2>
        <p className="text-[#475569]">Questions? Email <a className="text-[#2563EB] underline" href="mailto:hello@unfollowr.app">hello@unfollowr.app</a>.</p>
      </section>
    </main>
  );
}


