// Parser for Instagram's "Download your information" export.
// Runs entirely in the browser: nothing here touches the network.
import { unzipSync } from "fflate";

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

/** Turn the user's picked files into text files, expanding any ZIPs. */
export async function readExportFiles(files: File[]): Promise<SourceFile[]> {
  const out: SourceFile[] = [];
  for (const f of files) {
    if (/\.zip$/i.test(f.name) || f.type === "application/zip" || f.type === "application/x-zip-compressed") {
      out.push(...unzipRelevant(new Uint8Array(await f.arrayBuffer())));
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
