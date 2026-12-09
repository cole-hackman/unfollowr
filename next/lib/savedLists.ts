// Lists the user builds while working through results, kept in this browser only
// (localStorage). Nothing here leaves the device.

export const MARKED_KEY = "unfollowr-marked"; // accounts the user marked as unfollowed
export const KEEP_KEY = "unfollowr-keep"; // accounts the user follows on purpose

export function loadSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr.filter((x) => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

export function saveSet(key: string, set: Set<string>): void {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(set).sort()));
  } catch {
    // storage full or disabled: the list still works for this visit
  }
}

/** Return a new set with `names` added (on=true) or removed (on=false), and persist it. */
export function updateSet(key: string, current: Set<string>, names: string[], on: boolean): Set<string> {
  const next = new Set(current);
  for (const n of names) {
    if (on) next.add(n);
    else next.delete(n);
  }
  saveSet(key, next);
  return next;
}

export function formatFollowedAt(seconds?: number): string | null {
  if (!seconds) return null;
  return new Date(seconds * 1000).toLocaleDateString(undefined, { month: "short", year: "numeric" });
}
