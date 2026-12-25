import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import { LARGE_ZIP_BYTES, analyze, parseExtras, parseInstagram, readExportFiles, unzipRelevant, unzipRelevantFrom, type SourceFile } from "./instagram";

const FIX = join(__dirname, "__fixtures__", "instagram");
const PUBLIC = join(__dirname, "..", "..", "public");

function fixture(name: string, as = name): SourceFile {
  return { name: as, text: readFileSync(join(FIX, name), "utf8") };
}

const usernames = (entries: { username: string }[]) => entries.map((e) => e.username).sort();

describe("parseInstagram (JSON)", () => {
  const files = [fixture("followers_1.json"), fixture("followers_2.json"), fixture("following.json")];

  it("reads every followers part, not just the first", () => {
    const parsed = parseInstagram(files);
    expect(usernames(parsed.followers)).toEqual(["alice.test", "bob_test", "carol_test", "fan_only_test"]);
  });

  it("reads following usernames from title, falling back to the _u/ href", () => {
    const parsed = parseInstagram(files);
    expect(usernames(parsed.following)).toEqual(["alice.test", "carol_test", "dave_test", "erin_test"]);
  });

  it("keeps follow timestamps", () => {
    const parsed = parseInstagram(files);
    expect(parsed.followers.find((e) => e.username === "carol_test")?.followedAt).toBe(1700000200);
    expect(parsed.following.find((e) => e.username === "dave_test")?.followedAt).toBe(1690000200);
    expect(parsed.format).toBe("JSON");
  });

  it("accepts the older relationships_followers wrapper", () => {
    const parsed = parseInstagram([fixture("followers_legacy.json", "followers.json"), fixture("following.json")]);
    expect(usernames(parsed.followers)).toEqual(["legacy_test"]);
  });

  it("ignores other files in the folder", () => {
    const parsed = parseInstagram([...files, fixture("pending_follow_requests.json")]);
    expect(parsed.followers.map((e) => e.username)).not.toContain("pending_test");
    expect(parsed.following.map((e) => e.username)).not.toContain("pending_test");
  });
});

describe("analyze", () => {
  it("splits into don't-follow-back, fans and mutuals across all parts", () => {
    const parsed = parseInstagram([fixture("followers_1.json"), fixture("followers_2.json"), fixture("following.json")]);
    const result = analyze(parsed);
    expect(usernames(result.nonFollowers)).toEqual(["dave_test", "erin_test"]);
    expect(usernames(result.fans)).toEqual(["bob_test", "fan_only_test"]);
    expect(usernames(result.mutuals)).toEqual(["alice.test", "carol_test"]);
  });
});

describe("parseInstagram (HTML)", () => {
  it("parses the bundled HTML samples", () => {
    const parsed = parseInstagram([
      { name: "followers_sample.html", text: readFileSync(join(PUBLIC, "instagram_followers_sample.html"), "utf8") },
      { name: "following_sample.html", text: readFileSync(join(PUBLIC, "instagram_following_sample.html"), "utf8") },
    ]);
    expect(parsed.format).toBe("HTML");
    expect(parsed.followers.length).toBeGreaterThan(0);
    expect(parsed.following.length).toBeGreaterThan(0);
  });

  it("merges multi-part HTML files", () => {
    const parsed = parseInstagram([
      { name: "followers_1.html", text: '<a href="https://www.instagram.com/one_test">one_test</a>' },
      { name: "followers_2.html", text: '<a href="https://www.instagram.com/two_test">two_test</a>' },
      { name: "following.html", text: '<a href="https://www.instagram.com/one_test">one_test</a>' },
    ]);
    expect(usernames(parsed.followers)).toEqual(["one_test", "two_test"]);
  });
});

describe("unzipRelevant", () => {
  it("pulls only the relationship lists out of an export ZIP", () => {
    const root = "connections/followers_and_following/";
    const zip = zipSync({
      [root + "followers_1.json"]: strToU8(fixture("followers_1.json").text),
      [root + "followers_2.json"]: strToU8(fixture("followers_2.json").text),
      [root + "following.json"]: strToU8(fixture("following.json").text),
      [root + "pending_follow_requests.json"]: strToU8(fixture("pending_follow_requests.json").text),
      "media/posts/photo.jpg": new Uint8Array(1024),
    });
    const files = unzipRelevant(zip);
    expect(files.map((f) => f.name).sort()).toEqual([
      "followers_1.json", "followers_2.json", "following.json", "pending_follow_requests.json",
    ]);
    const result = analyze(parseInstagram(files));
    expect(usernames(result.nonFollowers)).toEqual(["dave_test", "erin_test"]);
  });
});

describe("parseExtras", () => {
  it("reads pending requests and recently unfollowed profiles with dates", () => {
    const extras = parseExtras([
      fixture("pending_follow_requests.json"),
      fixture("recently_unfollowed_profiles.json"),
      fixture("followers_1.json"),
    ]);
    expect(extras.pending).toEqual([{ username: "pending_test", followedAt: 1700000400 }]);
    expect(extras.recentlyUnfollowed).toEqual([
      { username: "gone_test", followedAt: 1700000500 },
      { username: "left_test", followedAt: 1700000600 },
    ]);
  });

  it("accepts the label_values shape", () => {
    const extras = parseExtras([fixture("pending_follow_requests_labels.json", "pending_follow_requests.json")]);
    expect(usernames(extras.pending)).toEqual(["label_test", "labeltext_test"]);
    expect(extras.pending.find((e) => e.username === "label_test")?.followedAt).toBe(1700000700);
  });

  it("is empty when the export lacks them, and they never leak into followers", () => {
    const files = [fixture("followers_1.json"), fixture("following.json"), fixture("pending_follow_requests.json")];
    expect(parseExtras(files.slice(0, 2))).toEqual({ pending: [], recentlyUnfollowed: [] });
    expect(usernames(parseInstagram(files).followers)).not.toContain("pending_test");
  });

  it("are pulled out of the ZIP", () => {
    const zip = zipSync({
      "connections/followers_and_following/pending_follow_requests.json": strToU8(fixture("pending_follow_requests.json").text),
      "connections/followers_and_following/recently_unfollowed_profiles.json": strToU8(fixture("recently_unfollowed_profiles.json").text),
      "media/photo.jpg": new Uint8Array([1, 2, 3]),
    });
    expect(unzipRelevant(zip).map((f) => f.name).sort()).toEqual(["pending_follow_requests.json", "recently_unfollowed_profiles.json"]);
  });
});

describe("deleted accounts", () => {
  it("drops Instagram's __deleted__ placeholders from every list", () => {
    const following: SourceFile = {
      name: "following.json",
      text: JSON.stringify({
        relationships_following: [
          { title: "real_test", string_list_data: [{ href: "https://www.instagram.com/_u/real_test", timestamp: 1 }] },
          { title: "__deleted__abcdefghij", string_list_data: [{ href: "https://www.instagram.com/_u/__deleted__abcdefghij", timestamp: 2 }] },
        ],
      }),
    };
    const followers: SourceFile = { name: "followers_1.json", text: "[]" };
    const html: SourceFile = {
      name: "following.html",
      text: '<a href="https://www.instagram.com/__deleted__xyz">__deleted__xyz</a><a href="https://www.instagram.com/ok_test">ok_test</a>',
    };
    expect(usernames(parseInstagram([following, followers]).following)).toEqual(["real_test"]);
    expect(usernames(parseInstagram([html]).following)).toEqual(["ok_test"]);
  });
});

describe("unzipRelevantFrom (large archives)", () => {
  const root = "connections/followers_and_following/";
  const lists = {
    [root + "followers_1.json"]: strToU8(fixture("followers_1.json").text),
    [root + "followers_2.json"]: strToU8(fixture("followers_2.json").text),
    [root + "following.json"]: strToU8(fixture("following.json").text),
    [root + "pending_follow_requests.json"]: strToU8(fixture("pending_follow_requests.json").text),
  };
  const media = { "media/posts/202612/photo.jpg": new Uint8Array(5000).fill(7), "media/reels/followers_note.txt": strToU8("not a list") };
  const sorted = (files: SourceFile[]) => [...files].sort((a, b) => a.name.localeCompare(b.name));
  const blob = (bytes: Uint8Array) => new Blob([bytes as BlobPart]);

  it("returns the same files as reading the whole archive", async () => {
    const zip = zipSync({ ...media, ...lists });
    const files = await unzipRelevantFrom(blob(zip));
    expect(files.map((f) => f.name).sort()).toEqual(["followers_1.json", "followers_2.json", "following.json", "pending_follow_requests.json"]);
    expect(sorted(files)).toEqual(sorted(unzipRelevant(zip)));
  });

  it("reads entries stored without compression and archives that end with a comment", async () => {
    const stored = zipSync({ ...media, ...lists }, { level: 0 });
    expect(sorted(await unzipRelevantFrom(blob(stored)))).toEqual(sorted(unzipRelevant(stored)));
    const withComment = zipSync({ ...media, ...lists }, { comment: "Exported for a.test \u2014 PK\u0005\u0006 is not the end record" });
    expect(sorted(await unzipRelevantFrom(blob(withComment)))).toEqual(sorted(unzipRelevant(withComment)));
  });

  it("reads archives written by another zip tool, including ZIP64", async () => {
    for (const name of ["export_infozip_stream.zip", "export_infozip_zip64.zip"]) {
      const zip = new Uint8Array(readFileSync(join(FIX, name)));
      const files = await unzipRelevantFrom(blob(zip));
      expect(files.map((f) => f.name).sort(), name).toEqual(["followers_1.json", "following.json", "pending_follow_requests.json"]);
      expect(sorted(files), name).toEqual(sorted(unzipRelevant(zip)));
      expect(usernames(parseInstagram(files).following), name).toEqual(["alice.test", "carol_test", "dave_test", "erin_test"]);
    }
  });

  it("only reads the directory and the list files", async () => {
    const zip = zipSync({ "media/video.mp4": new Uint8Array(400_000), ...lists }, { level: 0 });
    let bytesRead = 0;
    const counting = {
      size: zip.length,
      slice: (start: number, end: number) => {
        bytesRead += end - start;
        return blob(zip.subarray(start, end));
      },
    };
    expect(sorted(await unzipRelevantFrom(counting))).toEqual(sorted(unzipRelevant(zip)));
    expect(bytesRead).toBeLessThan(80_000);
  });

  it("rejects what is not a ZIP, or a truncated one", async () => {
    await expect(unzipRelevantFrom(blob(strToU8("not a zip at all")))).rejects.toThrow();
    const zip = zipSync(lists);
    await expect(unzipRelevantFrom(blob(zip.subarray(0, zip.length - 30)))).rejects.toThrow();
  });
});

describe("readExportFiles", () => {
  const lists = {
    "connections/followers_and_following/followers_1.json": strToU8(fixture("followers_1.json").text),
    "connections/followers_and_following/following.json": strToU8(fixture("following.json").text),
  };
  const names = (files: SourceFile[]) => files.map((f) => f.name).sort();

  it("reads a small ZIP whole and passes other files through", async () => {
    const zip = new File([zipSync(lists) as BlobPart], "export.zip", { type: "application/zip" });
    const loose = new File([fixture("followers_2.json").text], "followers_2.json", { type: "application/json" });
    expect(names(await readExportFiles([zip, loose]))).toEqual(["followers_1.json", "followers_2.json", "following.json"]);
  });

  it("does not load a large ZIP into memory", async () => {
    const big = zipSync({ "media/video.mp4": new Uint8Array(LARGE_ZIP_BYTES), ...lists }, { level: 0 });
    const file = new File([big as BlobPart], "instagram-export.zip", { type: "application/zip" });
    file.arrayBuffer = () => Promise.reject(new Error("the whole archive was read"));
    expect(names(await readExportFiles([file]))).toEqual(["followers_1.json", "following.json"]);
  });

  it("falls back to reading a large ZIP whole when its directory cannot be read in pieces", async () => {
    const big = zipSync({ "media/video.mp4": new Uint8Array(LARGE_ZIP_BYTES), ...lists }, { level: 0 });
    const file = new File([big as BlobPart], "instagram-export.zip", { type: "application/zip" });
    file.slice = () => {
      throw new Error("slice is not available");
    };
    expect(names(await readExportFiles([file]))).toEqual(["followers_1.json", "following.json"]);
  });
});
