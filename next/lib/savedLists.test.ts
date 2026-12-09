import { beforeEach, describe, expect, it } from "vitest";
import { KEEP_KEY, formatFollowedAt, loadSet, updateSet } from "./savedLists";

// Minimal in-memory localStorage for the Node test environment.
const store = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
  },
});

describe("saved lists", () => {
  beforeEach(() => localStorage.clear());

  it("persists additions and removals across loads", () => {
    let keep = loadSet(KEEP_KEY);
    keep = updateSet(KEEP_KEY, keep, ["b_test", "a_test"], true);
    expect(Array.from(loadSet(KEEP_KEY))).toEqual(["a_test", "b_test"]);
    updateSet(KEEP_KEY, keep, ["a_test"], false);
    expect(Array.from(loadSet(KEEP_KEY))).toEqual(["b_test"]);
  });

  it("ignores corrupt storage", () => {
    localStorage.setItem(KEEP_KEY, "{not json");
    expect(loadSet(KEEP_KEY).size).toBe(0);
    localStorage.setItem(KEEP_KEY, JSON.stringify([1, "ok_test"]));
    expect(Array.from(loadSet(KEEP_KEY))).toEqual(["ok_test"]);
  });

  it("formats follow dates and skips missing ones", () => {
    expect(formatFollowedAt(undefined)).toBeNull();
    expect(formatFollowedAt(1700000000)).toMatch(/2023/);
  });
});
