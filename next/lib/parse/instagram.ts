// Parser for Instagram's "Download your information" export.
// Runs entirely in the browser: nothing here touches the network.
import { inflateSync, strFromU8, unzipSync } from "fflate";

export type SourceFile = { name: string; text: string };
export type Entry = { username: string; followedAt?: number };
export type ParsedExport = { followers: Entry[]; following: Entry[]; format: "JSON" | "HTML" };
export type Analysis = { nonFollowers: Entry[]; fans: Entry[]; mutuals: Entry[] };

type ListKind = "followers" | "following" | "pending" | "recentlyUnfollowed";

/** Lists beyond followers/following that the export also carries. */
export type ExtraLists = { pending: Entry[]; recentlyUnfollowed: Entry[] };

const RESERVED = new Set([
  "accounts", "about", "explore", "developer", "developers", "legal", "directory", "subscriptions",
  "privacy", "terms", "blog", "press", "api", "p", "stories", "reels", "reel", "tv", "igtv", "challenge",
  "session", "ads", "help", "meta", "web", "oauth", "graphql", "notifications", "accountscenter",
  "download", "locations", "emails", "n", "policies",
]);

// Instagram writes "__deleted__<id>" in place of deleted or deactivated accounts: there is no
// profile to open or unfollow, so they are dropped from every list.
const isDeletedPlaceholder = (u: string) => u.startsWith("__deleted__");

const isLikelyUsername = (u: string) =>
  /^[a-z0-9._]{1,30}$/.test(u) && !RESERVED.has(u) && !isDeletedPlaceholder(u);

function basename(path: string): string {
  return path.split(/[\\/]/).pop()!.toLowerCase();
}

/** Which list a file holds, judged by its name; null for every other file in the export. */
export function listKind(path: string): ListKind | null {
  const name = basename(path);
  if (!/\.(json|html?)$/.test(name)) return null;
  if (name.startsWith("pending_follow_requests")) return "pending";
  if (name.startsWith("recently_unfollowed")) return "recentlyUnfollowed";
  const hasFollowers = name.includes("followers");
  const hasFollowing = name.includes("following");
  if (hasFollowers === hasFollowing) return null; // neither, or a combined file we don't understand
  return hasFollowers ? "followers" : "following";
}

/** Extract only the relationship list files from an export ZIP, skipping media. */
export function unzipRelevant(bytes: Uint8Array): SourceFile[] {
  const entries = unzipSync(bytes, { filter: (f) => listKind(f.name) !== null });
  const decoder = new TextDecoder("utf-8");
  return Object.entries(entries).map(([path, data]) => ({ name: basename(path), text: decoder.decode(data) }));
}

/** Anything that can be read in pieces: a File in the browser, a Blob in tests. */
export type Sliceable = { size: number; slice(start: number, end: number): { arrayBuffer(): Promise<ArrayBuffer> } };

// An export that includes photos and videos can be several gigabytes, while the lists are a few
// hundred kilobytes. From this size up, only the ZIP's directory and the list files are read.
export const LARGE_ZIP_BYTES = 32 * 1024 * 1024;

const SIG_LOCAL = 0x04034b50;
const SIG_CENTRAL = 0x02014b50;
const SIG_END = 0x06054b50;
const SIG_END64 = 0x06064b50;
const SIG_END64_LOCATOR = 0x07064b50;
const MAX_DIRECTORY_BYTES = 64 * 1024 * 1024;
// A list of a few million accounts is tens of megabytes; anything past this is a corrupt size.
const MAX_LIST_BYTES = 256 * 1024 * 1024;

async function view(file: Sliceable, start: number, length: number): Promise<DataView> {
  if (!(start >= 0) || !(length >= 0) || start + length > file.size) throw new Error("ZIP: range outside the file");
  const buf = await file.slice(start, start + length).arrayBuffer();
  if (buf.byteLength !== length) throw new Error("ZIP: short read");
  return new DataView(buf);
}

const u64 = (v: DataView, at: number) => Number(v.getBigUint64(at, true));

type Directory = { offset: number; size: number; entries: number; zip64: boolean };

/** Where the ZIP's directory sits, read from the end-of-directory record (ZIP64 aware). */
async function findDirectory(file: Sliceable): Promise<Directory> {
  const tailLength = Math.min(file.size, 22 + 0xffff);
  const tailStart = file.size - tailLength;
  const tail = await view(file, tailStart, tailLength);
  let end = -1;
  for (let i = tailLength - 22; i >= 0; i--) {
    // The record ends with a comment whose length it states: require that to reach the end of the file.
    if (tail.getUint32(i, true) === SIG_END && i + 22 + tail.getUint16(i + 20, true) === tailLength) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new Error("ZIP: no end-of-directory record");
  let entries = tail.getUint16(end + 10, true);
  let size = tail.getUint32(end + 12, true);
  let offset = tail.getUint32(end + 16, true);
  // A ZIP64 archive puts the real numbers in a second record, found through a locator just before this one.
  const locatorAt = tailStart + end - 20;
  const locator = locatorAt >= 0 ? await view(file, locatorAt, 20) : null;
  const zip64 = locator !== null && locator.getUint32(0, true) === SIG_END64_LOCATOR;
  if (zip64) {
    const end64 = await view(file, u64(locator, 8), 56);
    if (end64.getUint32(0, true) !== SIG_END64) throw new Error("ZIP: no ZIP64 end record");
    entries = u64(end64, 32);
    size = u64(end64, 40);
    offset = u64(end64, 48);
  } else if (size === 0xffffffff || offset === 0xffffffff) {
    throw new Error("ZIP: no ZIP64 locator");
  }
  if (size > MAX_DIRECTORY_BYTES) throw new Error("ZIP: directory too large");
  return { offset, size, entries, zip64 };
}

type DirectoryEntry = { path: string; method: number; packed: number; unpacked: number; localOffset: number };

/**
 * The relationship list files of an export ZIP, read without loading the archive: first the
 * directory at the end of the file, then only the entries `listKind` recognises.
 * Throws on anything it does not understand, so the caller can fall back to `unzipRelevant`.
 */
export async function unzipRelevantFrom(file: Sliceable): Promise<SourceFile[]> {
  const where = await findDirectory(file);
  const dir = await view(file, where.offset, where.size);
  // Keyed by path: when an archive lists a path twice, the later entry replaces the earlier one,
  // as it does when the whole archive is unzipped.
  const wanted = new Map<string, DirectoryEntry>();
  let count = 0;
  let at = 0;
  while (at + 46 <= dir.byteLength) {
    if (dir.getUint32(at, true) !== SIG_CENTRAL) throw new Error("ZIP: bad directory entry");
    const flags = dir.getUint16(at + 8, true);
    const method = dir.getUint16(at + 10, true);
    let packed = dir.getUint32(at + 20, true);
    let unpacked = dir.getUint32(at + 24, true);
    const nameLength = dir.getUint16(at + 28, true);
    const extraLength = dir.getUint16(at + 30, true);
    const commentLength = dir.getUint16(at + 32, true);
    let localOffset = dir.getUint32(at + 42, true);
    const extraStart = at + 46 + nameLength;
    const extraEnd = extraStart + extraLength;
    if (extraEnd + commentLength > dir.byteLength) throw new Error("ZIP: directory entry runs past the directory");
    // Names are UTF-8 only when the entry says so, latin1 otherwise: the same rule unzipSync applies.
    const path = strFromU8(new Uint8Array(dir.buffer, dir.byteOffset + at + 46, nameLength), !(flags & 0x800));
    // ZIP64: sizes and offset that do not fit 32 bits move to an extra field, in this order.
    for (let e = extraStart; e + 4 <= extraEnd; ) {
      const id = dir.getUint16(e, true);
      const length = dir.getUint16(e + 2, true);
      if (id === 0x0001) {
        let f = e + 4;
        if (unpacked === 0xffffffff) { unpacked = u64(dir, f); f += 8; }
        if (packed === 0xffffffff) { packed = u64(dir, f); f += 8; }
        if (localOffset === 0xffffffff) { localOffset = u64(dir, f); }
      }
      e += 4 + length;
    }
    at = extraEnd + commentLength;
    count++;
    if (path.endsWith("/") || listKind(path) === null) continue;
    if (flags & 1) throw new Error("ZIP: encrypted entry");
    wanted.set(path, { path, method, packed, unpacked, localOffset });
  }
  // The directory must be exactly as long, and hold exactly as many entries, as the end record says.
  // Without ZIP64 the record keeps only the low 16 bits of the count.
  if (at !== dir.byteLength) throw new Error("ZIP: directory length mismatch");
  if (where.zip64 ? count !== where.entries : count % 0x10000 !== where.entries) throw new Error("ZIP: entry count mismatch");

  const decoder = new TextDecoder("utf-8");
  const out: SourceFile[] = [];
  for (const entry of wanted.values()) {
    if (entry.unpacked > MAX_LIST_BYTES) throw new Error("ZIP: list too large");
    if (entry.method === 0 ? entry.packed !== entry.unpacked : entry.unpacked > entry.packed * 1032) {
      throw new Error("ZIP: sizes do not fit the compression method");
    }
    const local = await view(file, entry.localOffset, 30);
    if (local.getUint32(0, true) !== SIG_LOCAL) throw new Error("ZIP: bad local header");
    const dataStart = entry.localOffset + 30 + local.getUint16(26, true) + local.getUint16(28, true);
    const data = new Uint8Array((await view(file, dataStart, entry.packed)).buffer);
    let bytes: Uint8Array;
    if (entry.method === 0) bytes = data;
    else if (entry.method === 8) bytes = inflateSync(data, { out: new Uint8Array(entry.unpacked) });
    else throw new Error("ZIP: unsupported compression");
    if (bytes.length !== entry.unpacked) throw new Error("ZIP: size mismatch");
    out.push({ name: basename(entry.path), text: decoder.decode(bytes) });
  }
  return out;
}

async function readZip(file: File): Promise<SourceFile[]> {
  if (file.size >= LARGE_ZIP_BYTES) {
    try {
      return await unzipRelevantFrom(file);
    } catch {
      // An archive layout this reader does not know: read it whole, as smaller ones are.
    }
  }
  return unzipRelevant(new Uint8Array(await file.arrayBuffer()));
}

/** Turn the user's picked files into text files, expanding any ZIPs. */
export async function readExportFiles(files: File[]): Promise<SourceFile[]> {
  const out: SourceFile[] = [];
  for (const f of files) {
    if (/\.zip$/i.test(f.name) || f.type === "application/zip" || f.type === "application/x-zip-compressed") {
      out.push(...(await readZip(f)));
    } else {
      out.push({ name: basename(f.name), text: await f.text() });
    }
  }
  return out;
}

function usernameFromHref(href?: string): string | null {
  if (!href) return null;
  const m = /https?:\/\/(?:www\.)?instagram\.com\/(?:_u\/)?([^\/\s?#]+)/i.exec(href);
  const cand = m?.[1]?.toLowerCase();
  return cand && isLikelyUsername(cand) ? cand : null;
}

function usernameFromText(text?: string): string | null {
  const m = /^@?([a-zA-Z0-9._]+)$/.exec((text || "").trim());
  const cand = m?.[1]?.toLowerCase();
  return cand && isLikelyUsername(cand) ? cand : null;
}

/** The records of one JSON file, whichever wrapper Instagram used that year. */
function jsonRecords(data: unknown): any[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === "object") {
    for (const key of ["relationships_followers", "relationships_following"]) {
      const v = (data as Record<string, unknown>)[key];
      if (Array.isArray(v)) return v;
    }
    // Other lists use their own wrapper key (e.g. relationships_follow_requests_sent): take the
    // first array, since Instagram renames these without notice.
    const first = Object.values(data as Record<string, unknown>).find(Array.isArray);
    if (first) return first as any[];
  }
  return [];
}

function parseJsonList(text: string): Entry[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return [];
  }
  const out: Entry[] = [];
  for (const rec of jsonRecords(data)) {
    const items: any[] = Array.isArray(rec?.string_list_data) ? rec.string_list_data : [];
    if (!items.length && Array.isArray(rec?.label_values)) {
      const entry = fromLabelValues(rec.label_values, rec?.timestamp);
      if (entry) out.push(entry);
      continue;
    }
    for (const item of items.length ? items : [{}]) {
      // The profile URL is the most reliable source. Followers files also carry the username in
      // `value`; newer following.json files carry it in `title` instead.
      const username =
        usernameFromHref(item?.href) ?? usernameFromText(item?.value) ?? usernameFromText(rec?.title);
      if (!username) continue;
      const ts = typeof item?.timestamp === "number" && item.timestamp > 0 ? item.timestamp : undefined;
      out.push({ username, followedAt: ts });
    }
  }
  return out;
}

/**
 * Newer exports store some lists as `label_values: [{label, value, href?}]` with labels in the
 * account's language, so the username is found by URL first, then by a "user"-like label.
 * Unverified against a real export: keep it lenient.
 */
function fromLabelValues(pairs: any[], recTimestamp?: unknown): Entry | null {
  let username: string | null = null;
  let ts: number | undefined = typeof recTimestamp === "number" && recTimestamp > 0 ? recTimestamp : undefined;
  for (const p of pairs) username ??= usernameFromHref(p?.href) ?? usernameFromHref(p?.value);
  for (const p of pairs) if (!username && /user/i.test(String(p?.label ?? ""))) username = usernameFromText(p?.value);
  for (const p of pairs) if (!ts && typeof p?.timestamp_value === "number") ts = p.timestamp_value;
  return username ? { username, followedAt: ts } : null;
}

function parseHtmlList(html: string): Entry[] {
  const out = new Set<string>();
  let m: RegExpExecArray | null;

  // 1) Full instagram.com profile URLs
  const hrefRegex = /href=["']https?:\/\/(?:www\.)?instagram\.com\/(?:_u\/)?([^\/"'?#]+)[^"']*["']/gi;
  while ((m = hrefRegex.exec(html))) {
    const cand = (m[1] || "").toLowerCase();
    if (isLikelyUsername(cand)) out.add(cand);
  }

  // 2) Generic anchors: relative URLs, app links, or a username as the link text
  const anchorRegex = /<a[^>]+href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gis;
  while ((m = anchorRegex.exec(html))) {
    const href = (m[1] || "").trim();
    let cand: string | null = null;
    const igMatch = href.match(/instagram\.com\/(?:_u\/)?([^\/\s?#"']+)/i);
    if (igMatch?.[1]) cand = igMatch[1].toLowerCase();
    else if (href.startsWith("instagram://user?username=")) {
      cand = href.split("instagram://user?username=")[1]?.split(/[&#?]/)[0]?.toLowerCase() || null;
    } else if (href.startsWith("/")) {
      cand = href.slice(1).split(/[/?#]/)[0]?.toLowerCase() || null;
    }
    if (cand && isLikelyUsername(cand)) {
      out.add(cand);
      continue;
    }
    const fromText = usernameFromText(m[2]);
    if (fromText) out.add(fromText);
  }

  // 3) @username anywhere
  const atRegex = /@([a-zA-Z0-9._]+)/g;
  while ((m = atRegex.exec(html))) {
    const cand = (m[1] || "").toLowerCase();
    if (isLikelyUsername(cand)) out.add(cand);
  }

  return Array.from(out, (username) => ({ username }));
}

/** Merge entries from every part, one per username, keeping the earliest timestamp. */
function dedupe(entries: Entry[]): Entry[] {
  const byName = new Map<string, Entry>();
  for (const e of entries) {
    const prev = byName.get(e.username);
    if (!prev) byName.set(e.username, { ...e });
    else if (e.followedAt && (!prev.followedAt || e.followedAt < prev.followedAt)) prev.followedAt = e.followedAt;
  }
  return Array.from(byName.values());
}

function parseList(files: SourceFile[], kind: ListKind): { entries: Entry[]; usedJson: boolean } {
  const mine = files.filter((f) => listKind(f.name) === kind);
  const json = dedupe(mine.filter((f) => /\.json$/i.test(f.name)).flatMap((f) => parseJsonList(f.text)));
  if (json.length) return { entries: json, usedJson: true };
  const html = dedupe(mine.filter((f) => /\.html?$/i.test(f.name)).flatMap((f) => parseHtmlList(f.text)));
  return { entries: html, usedJson: false };
}

/** Pending follow requests you sent, and profiles you recently unfollowed. Empty when absent. */
export function parseExtras(files: SourceFile[]): ExtraLists {
  const byNameSorted = (e: Entry[]) => e.sort((a, b) => a.username.localeCompare(b.username));
  return {
    pending: byNameSorted(parseList(files, "pending").entries),
    recentlyUnfollowed: byNameSorted(parseList(files, "recentlyUnfollowed").entries),
  };
}

export function parseInstagram(files: SourceFile[]): ParsedExport {
  const followers = parseList(files, "followers");
  const following = parseList(files, "following");
  return {
    followers: followers.entries,
    following: following.entries,
    format: followers.usedJson || following.usedJson ? "JSON" : "HTML",
  };
}

const byName = (a: Entry, b: Entry) => a.username.localeCompare(b.username);

export function analyze({ followers, following }: ParsedExport): Analysis {
  const followerSet = new Set(followers.map((e) => e.username));
  const followingSet = new Set(following.map((e) => e.username));
  return {
    nonFollowers: following.filter((e) => !followerSet.has(e.username)).sort(byName),
    fans: followers.filter((e) => !followingSet.has(e.username)).sort(byName),
    mutuals: following.filter((e) => followerSet.has(e.username)).sort(byName),
  };
}
