import { describe, expect, it } from "vitest";
import { ALPHA_CHIPS, filterResults, matchesAlpha } from "./resultsFilter";

const accounts = ["adidas", "Anna.k", "ben_10", "_charlie", ".dot.name", "9lives", "zed"].map((username, i) => ({ username, followedAt: 1700000000 + i }));
const names = (chip: string, query = "") => filterResults(accounts, chip, query).map((a) => a.username);

describe("results filter", () => {
  it("offers All, the 26 letters in order, then #", () => {
    expect(ALPHA_CHIPS).toHaveLength(28);
    expect(ALPHA_CHIPS.join(" ")).toBe("All A B C D E F G H I J K L M N O P Q R S T U V W X Y Z #");
  });

  it("returns the list itself under All with no search", () => {
    expect(filterResults(accounts, "All", "")).toBe(accounts);
  });

  it("keeps each account object as it was", () => {
    expect(filterResults(accounts, "Z", "")).toEqual([{ username: "zed", followedAt: 1700000006 }]);
    expect(filterResults(accounts, "Z", "")[0]).toBe(accounts[6]);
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
    expect(names("A", "nn")).toEqual(["Anna.k"]);
    expect(names("#", "dot")).toEqual([".dot.name"]);
    expect(names("A", "zed")).toEqual([]);
  });

  it("treats the search text literally", () => {
    expect(names("All", ".")).toEqual(["Anna.k", ".dot.name"]);
    expect(names("All", " an ")).toEqual([]);
  });

  it("compares a value that is not a chip with the first character as it is", () => {
    // A link can carry any ?letter= value.
    expect(names("zz")).toEqual([]);
    expect(names("a")).toEqual([]);
    expect(names("9")).toEqual(["9lives"]);
  });
});
