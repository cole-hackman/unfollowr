import { describe, expect, it } from "vitest";
import { likelyPublic } from "./likelyPublic";

describe("likelyPublic", () => {
  it("flags creators, artists and brands by their usernames", () => {
    for (const u of ["grevvymusic", "chromeheartsofficial", "beavedj", "rossi.dj_", "djsnake", "cpmustangnews", "prank_inc", "boilerroom.tv", "hardrecords", "deepcutstv", "malkimixes", "edm.us", "uss.event"]) {
      expect(likelyPublic(u), u).toBe(true);
    }
  });

  it("leaves ordinary names alone", () => {
    for (const u of ["olivia_smith", "husband_jake", "magnus.k", "stuart99", "marco.r", "nate_sib", "_charlie.mcmanus", "heart.eyes", "liv", "antonio"]) {
      expect(likelyPublic(u), u).toBe(false);
    }
  });
});
