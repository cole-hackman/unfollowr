import { beforeEach, describe, expect, it } from "vitest";
import { SNAPSHOT_KEY, clearSnapshot, diffFollowers, loadSnapshot, saveSnapshot } from "./snapshot";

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

describe("diffFollowers", () => {
  it("finds who unfollowed you and who is new", () => {
    const diff = diffFollowers(["a_test", "b_test", "c_test"], ["b_test", "c_test", "d_test", "e_test"]);
    expect(diff.lost).toEqual(["a_test"]);
    expect(diff.gained).toEqual(["d_test", "e_test"]);
  });

  it("is empty when nothing changed", () => {
    expect(diffFollowers(["a_test"], ["a_test"])).toEqual({ lost: [], gained: [] });
  });
});

describe("snapshot storage", () => {
  beforeEach(() => localStorage.clear());

  it("round-trips followers and the save time", () => {
    saveSnapshot(["b_test", "a_test"], 1_700_000_000_000);
    expect(loadSnapshot()).toEqual({ v: 1, savedAt: 1_700_000_000_000, followers: ["a_test", "b_test"] });
  });

  it("returns null when missing, corrupt or the wrong shape", () => {
    expect(loadSnapshot()).toBeNull();
    localStorage.setItem(SNAPSHOT_KEY, "{oops");
    expect(loadSnapshot()).toBeNull();
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({ v: 1, savedAt: "x", followers: [] }));
    expect(loadSnapshot()).toBeNull();
  });

  it("clears", () => {
    saveSnapshot(["a_test"]);
    clearSnapshot();
    expect(loadSnapshot()).toBeNull();
  });
});
