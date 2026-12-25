import type { Metadata } from "next";

// The page only shows what this browser holds, so there is nothing to index.
export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default function ResultsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
