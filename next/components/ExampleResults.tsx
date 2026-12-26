import { Bookmark, ExternalLink } from "lucide-react";
import { AnimatedList } from "@/components/magicui/AnimatedList";

// Made-up accounts. They sit in the same row layout as the real results page.
const EXAMPLES = [
  { username: "old_gym_2019", followed: "Jan 2019", kept: false },
  { username: "festival_tix", followed: "Jun 2022", kept: false },
  { username: "flatmates_band", followed: "Sep 2020", kept: true },
  { username: "corner_cafe", followed: "Mar 2024", kept: false },
];

/** Shows what step 3 looks like before the visitor has an export to upload. */
export function ExampleResults() {
  return (
    <div className="mt-5 grid gap-8 rounded-2xl border-[1.5px] border-[color:var(--border)] bg-[color:var(--surface)] px-7 py-8 md:grid-cols-2 md:items-center md:gap-12 md:px-10">
      <div className="min-w-0">
        <h3 className="mb-2 text-[17px] font-semibold tracking-[-0.01em] text-[color:var(--text)]">
          What your results look like
        </h3>
        <p className="text-sm leading-[22px] text-[color:var(--text-muted)]">
          Every account that doesn&apos;t follow you back, with the month you followed it when your export includes the
          date. Bookmark the ones you follow on purpose, and open the rest on Instagram to decide.
        </p>
      </div>
      <div className="min-w-0">
        <p className="mb-3 flex items-baseline justify-between gap-3 text-[13px] text-[color:var(--text-muted)]">
          <span className="font-medium text-[color:var(--text)]">4 accounts don&apos;t follow you back</span>
          <span>Example</span>
        </p>
        <AnimatedList>
          {EXAMPLES.map((e) => (
            <div
              key={e.username}
              className="flex items-center gap-3 rounded-[12px] border border-[color:var(--border)] bg-[color:var(--surface)] px-3 py-2.5"
            >
              <div
                aria-hidden
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--primary)] text-sm font-semibold text-white"
              >
                {e.username[0].toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[color:var(--text)]">@{e.username}</p>
                <p className="text-[12px] text-[color:var(--text-muted)]">Followed {e.followed}</p>
              </div>
              <Bookmark
                size={16}
                className={`shrink-0 ${e.kept ? "text-[color:var(--primary)]" : "text-[color:var(--text-muted)]"}`}
                fill={e.kept ? "currentColor" : "none"}
                aria-hidden
              />
              <ExternalLink size={16} className="shrink-0 text-[color:var(--text-muted)]" aria-hidden />
            </div>
          ))}
        </AnimatedList>
      </div>
    </div>
  );
}
