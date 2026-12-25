import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { HOME_FAQ, faqPageSchema } from "./faq";

// The site records usage events, so only claims about the export files are true.
const ROOT = join(__dirname, "..");
const FALSE_CLAIMS = [
  /nothing is (uploaded|sent)/i,
  /no data (is ever|leaves)/i,
  /your data (never leaves|stays on)/i,
  /contain no personal data/i,
  /anonymous usage/i,
];

function sources(folder: string): string[] {
  return readdirSync(join(ROOT, folder), { recursive: true, encoding: "utf8" })
    .filter((name) => /\.tsx?$/.test(name) && !name.endsWith(".test.ts"))
    .map((name) => join(ROOT, folder, name));
}

function text(file: string) {
  return readFileSync(file, "utf8").replace(/\s+/g, " ");
}

describe("public privacy claims", () => {
  it("never say that no data is sent", () => {
    const found = [...sources("app"), ...sources("components"), ...sources("lib")].flatMap((file) =>
      FALSE_CLAIMS.filter((claim) => claim.test(text(file))).map((claim) => `${file}: ${claim}`),
    );
    expect(found).toEqual([]);
  });

  it("give the same FAQ answer on the page and in the structured data", () => {
    const answers = faqPageSchema(HOME_FAQ).mainEntity.map((q) => q.acceptedAnswer.text);
    expect(answers.length).toBeGreaterThan(0);
    expect(answers).toEqual(HOME_FAQ.map((item) => item.answer));
    // Both the visible list and the home page tag must read the shared list, not their own copy.
    expect(text(join(ROOT, "components/FAQ.tsx"))).toContain("HOME_FAQ.map(");
    expect(text(join(ROOT, "app/page.tsx"))).toContain("faqPageSchema(HOME_FAQ)");
    expect(text(join(ROOT, "app/layout.tsx"))).not.toContain("faqPageSchema(");
    for (const file of [...sources("app"), ...sources("components")]) {
      const source = text(file);
      // FAQ data is only ever built by faqPageSchema, never written out by hand.
      expect(source, file).not.toContain("FAQPage");
      for (const item of HOME_FAQ) {
        expect(source, file).not.toContain(item.question);
        expect(source, file).not.toContain(item.answer);
      }
    }
  });
});
