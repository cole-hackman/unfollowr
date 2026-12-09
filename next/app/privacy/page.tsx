import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Unfollowr",
  description: "How Unfollowr handles your data. Local-first processing with privacy by default.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="mb-2 text-3xl font-bold text-[#0F172A]">Privacy Policy</h1>
      <p className="mb-6 text-sm text-[#475569]">Last updated: {new Date().toLocaleDateString()}</p>
      <section className="mb-6">
        <h2 className="mb-2 text-xl font-semibold text-[#0F172A]">Local-first processing</h2>
        <p className="text-[#475569]">Your Instagram export files are processed directly in your browser. We don’t upload or store your files on our servers.</p>
      </section>
      <section className="mb-6">
        <h2 className="mb-2 text-xl font-semibold text-[#0F172A]">What stays in your browser</h2>
        <p className="text-[#475569]">To show who unfollowed you since your last visit, Unfollowr saves a list of your followers&apos; usernames in your browser&apos;s local storage, along with the accounts you mark as unfollowed or keep. This stays on your device and is never sent to us. You can delete the snapshot from the results page, or clear all of it by clearing this site&apos;s data in your browser.</p>
      </section>
      <section className="mb-6">
        <h2 className="mb-2 text-xl font-semibold text-[#0F172A]">AI usage</h2>
        <p className="text-[#475569]">When enabled, we may use Google AI to enrich labels. This does not store your files and is optional. The assistant feature is coming soon.</p>
      </section>
      <section className="mb-6">
        <h2 className="mb-2 text-xl font-semibold text-[#0F172A]">Data retention</h2>
        <p className="text-[#475569]">We do not retain your export files. Any anonymous usage metrics contain no personal data.</p>
      </section>
      <section>
        <h2 className="mb-2 text-xl font-semibold text-[#0F172A]">Contact</h2>
        <p className="text-[#475569]">Questions? Email <a className="text-[#2563EB] underline" href="mailto:hello@unfollowr.app">hello@unfollowr.app</a>.</p>
      </section>
    </main>
  );
}


