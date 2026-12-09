"use client";
import { History } from "lucide-react";
import type { FollowerDiff } from "@/lib/snapshot";

function formatDay(ms: number): string {
  return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

/** Explains the follower snapshot kept in this browser and summarises changes since the last one. */
export function DiffBanner({
  diff,
  followerCount,
  forgotten,
  onShowLost,
  onShowGained,
  onForget,
}: {
  diff: FollowerDiff;
  followerCount: number;
  forgotten: boolean;
  onShowLost: () => void;
  onShowGained: () => void;
  onForget: () => void;
}) {
  const linkClass =
    "font-medium text-[color:var(--primary)] underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none";

  if (forgotten) {
    return (
      <div className="mb-6 rounded-[14px] border border-[color:var(--border)] bg-[color:var(--surface)] p-4 text-sm text-[color:var(--text-muted)]" role="status">
        Snapshot deleted from this browser. Your next upload will start a new one.
      </div>
    );
  }

  return (
    <div className="mb-6 flex flex-col gap-3 rounded-[14px] border border-[color:var(--border)] bg-[color:var(--surface)] p-4 sm:flex-row sm:items-start">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[color:var(--primary-soft)] text-[color:var(--primary)]">
        <History size={18} aria-hidden />
      </div>
      <div className="min-w-0 flex-1 text-sm leading-relaxed text-[color:var(--text-muted)]">
        {diff.since === null ? (
          <>
            <p className="font-medium text-[color:var(--text)]">Saved a snapshot of your {followerCount} followers in this browser.</p>
            <p>Upload a newer export later and we&apos;ll show who unfollowed you in between. It stays on this device.</p>
          </>
        ) : diff.lost.length === 0 && diff.gained.length === 0 ? (
          <>
            <p className="font-medium text-[color:var(--text)]">No changes since your upload on {formatDay(diff.since)}.</p>
            <p>Nobody unfollowed you and no new followers. If this is the same export as last time, request a fresh one from Instagram.</p>
          </>
        ) : (
          <>
            <p className="font-medium text-[color:var(--text)]">
              Since your upload on {formatDay(diff.since)}:{" "}
              <button type="button" onClick={onShowLost} className={linkClass}>
                {diff.lost.length} unfollowed you
              </button>
              {" · "}
              <button type="button" onClick={onShowGained} className={linkClass}>
                {diff.gained.length} new {diff.gained.length === 1 ? "follower" : "followers"}
              </button>
            </p>
            <p>Someone who changed their username shows up in both lists. Saved as the new snapshot.</p>
          </>
        )}
      </div>
      <button
        type="button"
        onClick={onForget}
        className="self-start text-[13px] text-[color:var(--text-muted)] underline-offset-2 hover:text-[color:var(--text)] hover:underline"
      >
        Delete snapshot
      </button>
    </div>
  );
}
