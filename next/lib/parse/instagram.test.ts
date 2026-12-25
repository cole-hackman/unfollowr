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

const dv = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/** Offsets of every local file header, found by signature. */
function localHeaders(zip: Uint8Array): number[] {
  const found: number[] = [];
  for (let i = 0; i + 4 <= zip.length; i++) if (dv(zip).getUint32(i, true) === 0x04034b50) found.push(i);
  return found;
}

/**
 * A ZIP written by hand, entries stored without compression, so tests can produce shapes
 * zipSync cannot: duplicate paths, an archive comment, ZIP64 sizes and offsets.
 */
function makeZip(
  files: { name: string | Uint8Array; data: Uint8Array }[],
  opts: { comment?: Uint8Array; zip64?: boolean; utf8Names?: boolean } = {},
): Uint8Array {
  const nameFlag = opts.utf8Names === false ? 0 : 0x800;
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const push = (list: Uint8Array[], length: number, fill: (v: DataView, bytes: Uint8Array) => void) => {
    const bytes = new Uint8Array(length);
    fill(dv(bytes), bytes);
    list.push(bytes);
    return bytes;
  };
  for (const file of files) {
    const name = typeof file.name === "string" ? strToU8(file.name) : file.name;
    const size = file.data.length;
    const local = push(parts, 30 + name.length, (v, bytes) => {
      v.setUint32(0, 0x04034b50, true);
      v.setUint16(4, 20, true);
      v.setUint16(6, nameFlag, true); // UTF-8 names unless told otherwise
      v.setUint32(18, size, true);
      v.setUint32(22, size, true);
      v.setUint16(26, name.length, true);
      bytes.set(name, 30);
    });
    parts.push(file.data);
    const extra = opts.zip64 ? 4 + 24 : 0;
    const at = offset;
    push(central, 46 + name.length + extra, (v, bytes) => {
      v.setUint32(0, 0x02014b50, true);
      v.setUint16(4, 45, true);
      v.setUint16(6, 45, true);
      v.setUint16(8, nameFlag, true);
      v.setUint32(20, opts.zip64 ? 0xffffffff : size, true);
      v.setUint32(24, opts.zip64 ? 0xffffffff : size, true);
      v.setUint16(28, name.length, true);
      v.setUint16(30, extra, true);
      v.setUint32(42, opts.zip64 ? 0xffffffff : at, true);
      bytes.set(name, 46);
      if (opts.zip64) {
        const e = 46 + name.length;
        v.setUint16(e, 0x0001, true);
        v.setUint16(e + 2, 24, true);
        v.setBigUint64(e + 4, BigInt(size), true); // original size
        v.setBigUint64(e + 12, BigInt(size), true); // compressed size
        v.setBigUint64(e + 20, BigInt(at), true); // local header offset
      }
    });
    offset += local.length + size;
  }
  const directorySize = central.reduce((n, c) => n + c.length, 0);
  parts.push(...central);
  if (opts.zip64) {
    push(parts, 56, (v) => {
      v.setUint32(0, 0x06064b50, true);
      v.setBigUint64(4, 44n, true);
      v.setUint16(12, 45, true);
      v.setUint16(14, 45, true);
      v.setBigUint64(24, BigInt(files.length), true);
      v.setBigUint64(32, BigInt(files.length), true);
      v.setBigUint64(40, BigInt(directorySize), true);
      v.setBigUint64(48, BigInt(offset), true);
    });
    push(parts, 20, (v) => {
      v.setUint32(0, 0x07064b50, true);
      v.setBigUint64(8, BigInt(offset + directorySize), true);
      v.setUint32(16, 1, true);
    });
  }
  const comment = opts.comment ?? new Uint8Array(0);
  push(parts, 22 + comment.length, (v, bytes) => {
    v.setUint32(0, 0x06054b50, true);
    v.setUint16(8, opts.zip64 ? 0xffff : files.length, true);
    v.setUint16(10, opts.zip64 ? 0xffff : files.length, true);
    v.setUint32(12, opts.zip64 ? 0xffffffff : directorySize, true);
    v.setUint32(16, opts.zip64 ? 0xffffffff : offset, true);
    v.setUint16(20, comment.length, true);
    bytes.set(comment, 22);
  });
  const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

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
  const entries = [
    { name: root + "media.bin", data: new Uint8Array(3000).fill(9) },
    { name: root + "followers_1.json", data: strToU8(fixture("followers_1.json").text) },
    { name: root + "following.json", data: strToU8(fixture("following.json").text) },
  ];

  it("returns the same files as reading the whole archive", async () => {
    const zip = zipSync({ ...media, ...lists });
    const files = await unzipRelevantFrom(blob(zip));
    expect(files.map((f) => f.name).sort()).toEqual(["followers_1.json", "followers_2.json", "following.json", "pending_follow_requests.json"]);
    expect(sorted(files)).toEqual(sorted(unzipRelevant(zip)));
  });

  it("reads entries stored without compression", async () => {
    const stored = zipSync({ ...media, ...lists }, { level: 0 });
    expect(sorted(await unzipRelevantFrom(blob(stored)))).toEqual(sorted(unzipRelevant(stored)));
  });

  it("reads archives written by another zip tool: piped with data descriptors, and ZIP64", async () => {
    for (const name of ["export_infozip_piped.zip", "export_infozip_zip64.zip"]) {
      const zip = new Uint8Array(readFileSync(join(FIX, name)));
      const files = await unzipRelevantFrom(blob(zip));
      expect(files.map((f) => f.name).sort(), name).toEqual(["followers_1.json", "following.json", "pending_follow_requests.json"]);
      expect(sorted(files), name).toEqual(sorted(unzipRelevant(zip)));
      expect(usernames(parseInstagram(files).following), name).toEqual(["alice.test", "carol_test", "dave_test", "erin_test"]);
    }
    // The fixtures must keep exercising what their names say.
    const piped = new Uint8Array(readFileSync(join(FIX, "export_infozip_piped.zip")));
    const withDescriptor = localHeaders(piped).filter((at) => dv(piped).getUint16(at + 6, true) & 8);
    expect(withDescriptor.length).toBeGreaterThan(0);
    const zip64 = new Uint8Array(readFileSync(join(FIX, "export_infozip_zip64.zip")));
    expect(dv(zip64).getUint32(zip64.length - 22 - 20, true)).toBe(0x07064b50);
  });

  it("finds the end record behind an archive comment, even one that contains its signature", async () => {
    const plain = makeZip(entries, { comment: strToU8("exported for a.test") });
    expect(sorted(await unzipRelevantFrom(blob(plain)))).toEqual(sorted(unzipRelevant(plain)));
    const tricky = makeZip(entries, { comment: new Uint8Array([0x50, 0x4b, 0x05, 0x06, ...new Uint8Array(30)]) });
    expect((await unzipRelevantFrom(blob(tricky))).map((f) => f.name).sort()).toEqual(["followers_1.json", "following.json"]);
  });

  it("reads ZIP64 sizes and offsets from the extra field", async () => {
    const zip = makeZip(entries, { zip64: true });
    const files = await unzipRelevantFrom(blob(zip));
    expect(sorted(files)).toEqual(sorted(unzipRelevant(zip)));
    expect(sorted(files)).toEqual(sorted(await unzipRelevantFrom(blob(makeZip(entries)))));
    expect(usernames(parseInstagram(files).followers)).toEqual(["alice.test", "bob_test"]);
  });

  it("lets a later entry replace an earlier one with the same path", async () => {
    const stale = { name: root + "followers_1.json", data: strToU8(fixture("followers_2.json").text) };
    const zip = makeZip([stale, ...entries]);
    const files = await unzipRelevantFrom(blob(zip));
    expect(sorted(files)).toEqual(sorted(unzipRelevant(zip)));
    expect(usernames(parseInstagram(files).followers)).toEqual(["alice.test", "bob_test"]);
  });

  it("keeps entries whose names differ only in bytes that are not UTF-8", async () => {
    // Without the UTF-8 flag names are latin1. Decoded as UTF-8, both bytes become the same
    // replacement character and one followers part would replace the other.
    const named = (byte: number) => new Uint8Array([...strToU8(root + "followers_"), byte, ...strToU8(".json")]);
    const zip = makeZip(
      [
        { name: named(0x82), data: strToU8(fixture("followers_1.json").text) },
        { name: named(0x83), data: strToU8(fixture("followers_2.json").text) },
      ],
      { utf8Names: false },
    );
    const files = await unzipRelevantFrom(blob(zip));
    expect(files).toHaveLength(2);
    expect(sorted(files)).toEqual(sorted(unzipRelevant(zip)));
    expect(usernames(parseInstagram(files).followers)).toEqual(["alice.test", "bob_test", "carol_test", "fan_only_test"]);
  });

  it("rejects a directory that is shorter or longer than the end record says", async () => {
    const zip = makeZip(entries);
    const end = zip.length - 22;
    const size = dv(zip).getUint32(end + 12, true);
    const firstEntry = 46 + (root + "media.bin").length;
    for (const wrong of [0, firstEntry, size - 1, size + 10]) {
      const damaged = zip.slice();
      dv(damaged).setUint32(end + 12, wrong, true);
      await expect(unzipRelevantFrom(blob(damaged)), `size ${wrong}`).rejects.toThrow();
    }
    const miscounted = zip.slice();
    dv(miscounted).setUint16(end + 10, 2, true);
    await expect(unzipRelevantFrom(blob(miscounted))).rejects.toThrow();
  });

  it("rejects entries it cannot read faithfully", async () => {
    const stored = makeZip(entries);
    const directory = dv(stored).getUint32(stored.length - 22 + 16, true);
    const second = directory + 46 + (root + "media.bin").length; // followers_1.json
    const encrypted = stored.slice();
    dv(encrypted).setUint16(second + 8, 0x801, true);
    await expect(unzipRelevantFrom(blob(encrypted))).rejects.toThrow();
    const badLocal = stored.slice();
    dv(badLocal).setUint32(dv(stored).getUint32(second + 42, true), 0, true);
    await expect(unzipRelevantFrom(blob(badLocal))).rejects.toThrow();
    const storedSizeLie = stored.slice();
    dv(storedSizeLie).setUint32(second + 24, dv(stored).getUint32(second + 24, true) + 1, true);
    await expect(unzipRelevantFrom(blob(storedSizeLie))).rejects.toThrow();
    // A deflated entry that claims to unpack to more than deflate can produce, or to an absurd
    // size: refused before any memory is set aside for it.
    const deflated = zipSync({ [root + "following.json"]: strToU8(fixture("following.json").text) }, { level: 9 });
    const entry = dv(deflated).getUint32(deflated.length - 22 + 16, true);
    const packed = dv(deflated).getUint32(entry + 20, true);
    const overRatio = deflated.slice();
    dv(overRatio).setUint32(entry + 24, packed * 1032 + 1, true);
    await expect(unzipRelevantFrom(blob(overRatio))).rejects.toThrow("sizes do not fit");
    const absurd = deflated.slice();
    dv(absurd).setUint32(entry + 24, 0x7fffffff, true);
    await expect(unzipRelevantFrom(blob(absurd))).rejects.toThrow("list too large");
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
