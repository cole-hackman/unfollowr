"use client";
import { motion } from "framer-motion";
import { Bookmark, ExternalLink } from "lucide-react";

export function UserCard({
  username,
  selected,
  onToggle,
  detail,
  unfollowed = false,
  kept,
  onToggleKeep,
}: {
  username: string;
  selected: boolean;
  onToggle: (v: boolean) => void;
  /** Secondary line, e.g. when the follow happened. */
  detail?: string;
  /** The user marked this account as unfollowed. */
  unfollowed?: boolean;
  /** Whether the account is on the keep list; undefined hides the keep control. */
  kept?: boolean;
  onToggleKeep?: () => void;
}) {
  const url = `https://instagram.com/${username}`;
  const initial = (username[0] || "").toUpperCase();

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ type: "tween", ease: "easeOut", duration: 0.16 }}
      className={`group relative flex items-center gap-3 rounded-[12px] border border-[color:var(--border)] bg-[color:var(--surface)] px-3 py-3 sm:px-4 text-sm shadow-sm transition hover:border-[color:var(--border-strong)] hover:bg-[color:var(--surface-2)] hover:shadow-md ${
        selected ? "bg-[color:var(--primary-soft)]/60" : ""
      }`}
    >
      {/* Avatar */}
      <div
        className={`flex h-10 w-10 shrink-0 sm:h-11 sm:w-11 items-center justify-center rounded-full text-sm font-semibold text-white ${
          unfollowed ? "bg-[color:var(--text-faint)]" : "bg-[linear-gradient(135deg,#2563EB,#60A5FA)]"
        }`}
      >
        {initial}
      </div>

      {/* Main content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <div
            className={`truncate text-sm font-medium ${
              unfollowed ? "text-[color:var(--text-muted)] line-through" : "text-[color:var(--text)]"
            }`}
          >
            @{username}
          </div>
          {unfollowed && (
            <span className="hidden shrink-0 rounded-full bg-[color:var(--surface-2)] px-2 sm:inline py-0.5 text-[11px] font-medium text-[color:var(--text-muted)]">
              Unfollowed
            </span>
          )}
          {kept && (
            <span className="hidden shrink-0 rounded-full bg-[color:var(--primary-soft)] px-2 sm:inline py-0.5 text-[11px] font-medium text-[color:var(--primary)]">
              Kept
            </span>
          )}
        </div>
        <div className="mt-0.5 truncate text-[12px] text-[color:var(--text-faint)]">
          {/* On phones the status pills move into this line to leave room for the username. */}
          {unfollowed && <span className="sm:hidden">Unfollowed · </span>}
          {kept && <span className="sm:hidden">Kept · </span>}
          {detail ?? "Instagram account"}
        </div>
      </div>

      {/* Right actions */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {onToggleKeep && (
          <button
            type="button"
            onClick={onToggleKeep}
            aria-pressed={!!kept}
            aria-label={kept ? `Remove @${username} from keep list` : `Keep following @${username}`}
            title={kept ? "Remove from keep list" : "Keep: you follow this account on purpose"}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-[10px] border transition ${
              kept
                ? "border-[color:var(--primary)] bg-[color:var(--primary-soft)] text-[color:var(--primary)]"
                : "border-[color:var(--border)] bg-[color:var(--surface-2)] text-[color:var(--text-muted)] hover:border-[color:var(--primary)] hover:bg-[color:var(--primary-soft)] hover:text-[color:var(--primary)]"
            }`}
          >
            <Bookmark className="h-4 w-4" fill={kept ? "currentColor" : "none"} aria-hidden />
          </button>
        )}
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[color:var(--border)] bg-[color:var(--surface-2)] text-[color:var(--text-muted)] transition hover:border-[color:var(--primary)] hover:bg-[color:var(--primary-soft)] hover:text-[color:var(--primary)]"
          aria-label={`Open @${username} on Instagram`}
        >
          <ExternalLink className="h-4 w-4" />
        </a>
        <label className="inline-flex items-center gap-2 text-xs text-[color:var(--text-muted)]">
          <input
            type="checkbox"
            checked={selected}
            onChange={(e) => onToggle(e.target.checked)}
            className="h-4 w-4 rounded border-[color:var(--border)] text-[color:var(--primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--primary-soft)]"
          />
          <span className="hidden sm:inline">Select</span>
        </label>
      </div>
    </motion.div>
  );
}
