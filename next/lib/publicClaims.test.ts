import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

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
    .filter((name) => name.endsWith(".tsx"))
    .map((name) => join(ROOT, folder, name));
}

function text(file: string) {
  return readFileSync(file, "utf8").replace(/\s+/g, " ");
}

describe("public privacy claims", () => {
  it("never say that no data is sent", () => {
    const found = [...sources("app"), ...sources("components")].flatMap((file) =>
      FALSE_CLAIMS.filter((claim) => claim.test(text(file))).map((claim) => `${file}: ${claim}`),
    );
    expect(found).toEqual([]);
  });

  it("give the same FAQ answer on the page and in the structured data", () => {
    const visible = [...text(join(ROOT, "components/FAQ.tsx")).matchAll(/ a: "([^"]+)"/g)].map((m) => m[1]);
    const schema = [...text(join(ROOT, "app/layout.tsx")).matchAll(/ answer: "([^"]+)"/g)].map((m) => m[1]);
    expect(visible.length).toBeGreaterThan(0);
    expect(schema).toEqual(visible);
  });
});
