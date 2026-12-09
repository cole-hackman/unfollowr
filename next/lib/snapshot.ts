// A snapshot of the user's followers, saved in this browser only (localStorage), so the
// next upload can show who unfollowed them in between. Nothing here leaves the device.

export const SNAPSHOT_KEY = "unfollowr-snapshot";
export const DIFF_KEY = "unfollowr-diff"; // sessionStorage: the diff for the current results

export type Snapshot = { v: 1; savedAt: number; followers: string[] };

/** What the results page shows. `since` is null on the first upload (nothing to compare). */
export type FollowerDiff = { since: number | null; lost: string[]; gained: string[] };

export function diffFollowers(previous: string[], current: string[]): { lost: string[]; gained: string[] } {
  const before = new Set(previous);
  const now = new Set(current);
  return {
    lost: previous.filter((u) => !now.has(u)).sort(),
    gained: current.filter((u) => !before.has(u)).sort(),
  };
}

export function loadSnapshot(): Snapshot | null {
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (s?.v !== 1 || typeof s.savedAt !== "number" || !Array.isArray(s.followers)) return null;
    return { v: 1, savedAt: s.savedAt, followers: s.followers.filter((u: unknown) => typeof u === "string") };
  } catch {
    return null;
  }
}

export function saveSnapshot(followers: string[], savedAt = Date.now()): void {
  try {
    const snap: Snapshot = { v: 1, savedAt, followers: [...followers].sort() };
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snap));
  } catch {
    // storage full or disabled: comparison just won't be available next time
  }
}

export function clearSnapshot(): void {
  try {
    localStorage.removeItem(SNAPSHOT_KEY);
  } catch {}
}
