import { describe, expect, it } from "vitest";
import { ALPHA_CHIPS, filterAccounts, matchesAlpha } from "./resultsFilter";

const accounts = ["adidas", "Anna.k", "ben_10", "_charlie", ".dot.name", "9lives", "zed"].map((username) => ({ username }));
const names = (chip: string, query = "") => filterAccounts(accounts, chip, query).map((a) => a.username);

describe("results filter", () => {
  it("offers All, the 26 letters and # once each", () => {
    expect(ALPHA_CHIPS).toHaveLength(28);
    expect(new Set(ALPHA_CHIPS).size).toBe(28);
    expect(ALPHA_CHIPS[0]).toBe("All");
    expect(ALPHA_CHIPS[27]).toBe("#");
  });

  it("keeps every account under All", () => {
    expect(names("All")).toEqual(accounts.map((a) => a.username));
  });

  it("matches a letter chip whatever the case of the username", () => {
    expect(names("A")).toEqual(["adidas", "Anna.k"]);
    expect(names("Z")).toEqual(["zed"]);
    expect(names("Q")).toEqual([]);
  });

  it("lists usernames that do not start with a letter under #", () => {
    expect(names("#")).toEqual(["_charlie", ".dot.name", "9lives"]);
  });

  it("puts every account under exactly one chip besides All", () => {
    for (const { username } of accounts) {
      const chips = ALPHA_CHIPS.filter((chip) => chip !== "All" && matchesAlpha(username, chip));
      expect(chips, username).toHaveLength(1);
    }
  });

  it("searches inside the chosen chip, ignoring case", () => {
    expect(names("All", "AN")).toEqual(["Anna.k"]);
    expect(names("#", "dot")).toEqual([".dot.name"]);
    expect(names("A", "zed")).toEqual([]);
  });

  it("shows nothing for a chip that does not exist", () => {
    expect(names("zz")).toEqual([]);
  });
});
