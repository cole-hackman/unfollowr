// Letter chips and search box above the results list.

/** "All", A to Z, then "#" for usernames that start with a digit, "_" or ".". */
export const ALPHA_CHIPS = ["All", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", "#"];

export function matchesAlpha(username: string, chip: string): boolean {
  if (chip === "All") return true;
  const first = (username[0] || "").toUpperCase();
  if (chip === "#") return !/^[A-Z]$/.test(first);
  return first === chip;
}

/** Accounts under the chosen chip whose username contains the search text, in their original order. */
export function filterAccounts<T extends { username: string }>(items: T[], chip: string, query: string): T[] {
  const q = query.toLowerCase();
  return items.filter((i) => matchesAlpha(i.username, chip) && (!q || i.username.toLowerCase().includes(q)));
}
