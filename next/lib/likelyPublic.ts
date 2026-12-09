// Guesses, from the username alone, whether an account is a creator, artist, brand or venue
// rather than a person. The export carries nothing else (no follower counts, no verified badge),
// so this is a hint for bulk-keeping, never a verdict.

// Distinctive enough to match anywhere in the name ("grevvymusic", "chromeheartsofficial").
const ANYWHERE = [
  "official", "music", "records", "recordings", "radio", "festival", "magazine", "apparel",
  "clothing", "collective", "presents", "studios", "beats", "productions", "entertainment",
  "podcast", "agency", "boutique", "brewing", "brewery", "restaurant", "gallery", "event",
  "tracks", "trax", "network", "sessions", "company", "comedy", "clips", "gpt", "techno",
  "worldwide", "blockparty",
];

// Matched at the start or end of a part of the name, split on dots, underscores and digits
// ("beavedj", "djsnake", "cpmustangnews"), when the rest is long enough to be a name of its own.
const AT_EDGES = [
  "dj", "news", "shop", "store", "wear", "label", "events", "media", "films", "daily", "live",
  "club", "sound", "audio", "fest", "crew", "studio", "tv", "edm", "mix", "mixes", "show", "llc",
];

// Too short or too common inside names ("band" in "husband", "mag" in "magnus"): only as a
// whole part of the name ("prank_inc", "rossi.dj_").
const WHOLE_ONLY = ["tv", "fm", "hq", "fc", "co", "inc", "mag", "nyc", "ldn", "app", "band", "art", "tour",
  "io", "ai", "house"];

export function likelyPublic(username: string): boolean {
  const u = username.toLowerCase();
  if (ANYWHERE.some((t) => u.includes(t))) return true;
  const parts = u.split(/[._\d]+/).filter(Boolean);
  return parts.some(
    (p) =>
      WHOLE_ONLY.includes(p) ||
      AT_EDGES.some((t) => p === t || (p.length >= t.length + 3 && (p.startsWith(t) || p.endsWith(t)))),
  );
}
