// The home page FAQ. The visible list and the FAQPage structured data both read it,
// so they cannot drift apart.
export type FaqItem = { question: string; answer: string };

export const HOME_FAQ: FaqItem[] = [
  { question: "Is my Instagram data private and secure?", answer: "Yes. Unfollowr processes your files entirely in your browser. Your files and the usernames in them are never uploaded. We do record basic usage data, such as page views and result counts; the privacy policy lists it." },
  { question: "How is this safer than other unfollower apps?", answer: "Most apps require your Instagram login, which risks your account. Unfollowr uses Instagram's official data export instead — no passwords, no API access, no account risk." },
  { question: "How do I download my Instagram data?", answer: "Go to Instagram Settings → Accounts Center → Your information and permissions → Download your information. Select Followers and Following in JSON or HTML format." },
  { question: "Do I need to log into Instagram to use this?", answer: "No. You never enter your Instagram credentials. You only upload the data export files that Instagram gives you." },
  { question: "Does it work on mobile?", answer: "Yes. The upload and results pages work on any modern mobile browser. Just make sure you can access your Instagram export files on your device." },
];

/** schema.org FAQPage for a list of questions shown on the page. */
export function faqPageSchema(items: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
