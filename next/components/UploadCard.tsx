"use client";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { motion } from "framer-motion";
import { Upload, FileText, X, Sparkles } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { analyze, parseExtras, parseInstagram, readExportFiles } from "@/lib/parse/instagram";
import { DIFF_KEY, diffFollowers, loadSnapshot, saveSnapshot, type FollowerDiff } from "@/lib/snapshot";

type Props = {
  onFilesReady: (files: File[]) => void;
};

export function UploadCard({ onFilesReady }: Props) {
  const router = useRouter();
  const [drag, setDrag] = useState(false);
  const [progress, setProgress] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<"idle" | "uploading" | "parsing" | "analyzing" | "complete">("idle");
  const [eta, setEta] = useState<number | null>(null);
  const etaTimerRef = useRef<number | null>(null);
  const analyzingRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Controlled easing toward phase caps
    const caps: Record<typeof phase, number> = {
      idle: 0,
      uploading: 60,
      parsing: 85,
      analyzing: 95,
      complete: 100
    } as const;
    const cap = caps[phase];
    if (progress < cap) {
      const t = window.setTimeout(() => setProgress((p) => Math.min(cap, p + 3)), 160);
      return () => window.clearTimeout(t);
    }
  }, [progress, phase]);

  useEffect(() => {
    // ETA countdown for parsing/analyzing
    if (phase === "parsing" || phase === "analyzing") {
      if (etaTimerRef.current) window.clearInterval(etaTimerRef.current);
      etaTimerRef.current = window.setInterval(() => {
        setEta((e) => (e == null ? null : Math.max(0, e - 1)));
      }, 1000);
      return () => { if (etaTimerRef.current) window.clearInterval(etaTimerRef.current); };
    } else {
      if (etaTimerRef.current) window.clearInterval(etaTimerRef.current);
    }
  }, [phase]);

  function accept(files: FileList | null) {
    if (!files || !files.length) return;
    setError(null);
    setPhase("uploading");
    setProgress(10);
    // Accept the export ZIP or the extracted JSON/HTML files; don't over-filter to avoid user confusion
    const list = Array.from(files).filter(f =>
      /json|html|zip/i.test(f.type) || /\.(json|html?|txt|zip)$/i.test(f.name)
    );
    setFiles(list);
    setTimeout(() => {
      // stay under cap until Analyze
      setProgress((p) => Math.max(p, 40));
    }, 400);
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  function resetInput() {
    setProgress(0);
    if (inputRef.current) inputRef.current.value = "";
  }

  const hasZip = files.some(isZip);
  const ready = hasZip || files.length >= 2;

  // Auto-run analysis once the export is present to avoid getting stuck at 60%
  useEffect(() => {
    if (phase === "uploading" && ready && !analyzingRef.current) {
      (async () => { await handleAnalyze(); })();
    }
  }, [files, phase]);

  const handleAnalyze = async () => {
    if (analyzingRef.current) return;
    analyzingRef.current = true;
    setError(null);
    const startedAt = performance.now();
    const realBytes = files.reduce((acc, f) => acc + (f.size || 0), 0);
    let stage = "read";
    try {
      setPhase("parsing");
      // simple ETA heuristic based on file sizes
      const totalBytes = files.reduce((acc, f) => acc + (f.size || 250_000), 0);
      const estimatedParse = Math.max(2, Math.min(10, Math.round(totalBytes / 750_000))); // ~0.75MB/s
      setEta(estimatedParse + 2);
      setProgress((p) => Math.max(p, 62));
      const sources = await readExportFiles(files);
      stage = "parse";
      setPhase("analyzing");
      setProgress((p) => Math.max(p, 80));
      const parsed = parseInstagram(sources);
      const parseMs = Math.round(performance.now() - startedAt);
      if (!parsed.followers.length || !parsed.following.length) {
        trackEvent("analysis_error", {
          stage: "parse",
          reason: !parsed.followers.length && !parsed.following.length ? "empty_result" : "missing_list",
          file_count: files.length,
          total_bytes: realBytes,
        });
        const missing = !parsed.followers.length && !parsed.following.length
          ? "followers or following"
          : !parsed.followers.length ? "followers" : "following";
        setError(`We couldn't find your ${missing} list in ${files.length > 1 ? "these files" : "this file"}. Upload the ZIP from Instagram, or the followers and following files inside it.`);
        setPhase("idle");
        setProgress(0);
        return;
      }
      const { nonFollowers, fans, mutuals } = analyze(parsed);
      const items = nonFollowers.map(e => ({ username: e.username, followedAt: e.followedAt, customTags: [], unfollowed: false }));
      const mutualItems = mutuals.map(e => ({ username: e.username, followedAt: e.followedAt, customTags: [], unfollowed: false }));
      const reverseItems = fans.map(e => ({ username: e.username, followedAt: e.followedAt, customTags: [], unfollowed: false }));
      const followerCount = parsed.followers.length;
      const followingCount = parsed.following.length;
      trackEvent("analysis_run", {
        parse_ms: parseMs,
        total_bytes: realBytes,
        file_count: files.length,
        accounts_count: followingCount,
        non_followers: nonFollowers.length,
        fans: fans.length,
        mutuals: Math.max(followingCount - nonFollowers.length, 0),
        export_format: parsed.format,
        input: hasZip ? "zip" : "files",
        ai_used: false,
      });
      try { sessionStorage.setItem("unfollowr-items", JSON.stringify(items)); } catch {}
      try { sessionStorage.setItem("unfollowr-stats", JSON.stringify({ followers: followerCount, following: followingCount })); } catch {}
      try { sessionStorage.setItem("unfollowr-items-reverse", JSON.stringify(reverseItems)); } catch {}
      try { sessionStorage.setItem("unfollowr-items-mutuals", JSON.stringify(mutualItems)); } catch {}
      try { sessionStorage.setItem("unfollowr-extras", JSON.stringify(parseExtras(sources))); } catch {}
      // Compare with the last upload in this browser, then save this one for next time.
      // The built-in sample files must never replace a real snapshot.
      if (!files.every(isSample)) {
        const currentFollowers = parsed.followers.map(e => e.username);
        const previous = loadSnapshot();
        const diff: FollowerDiff = previous
          ? { since: previous.savedAt, ...diffFollowers(previous.followers, currentFollowers) }
          : { since: null, lost: [], gained: [] };
        saveSnapshot(currentFollowers);
        try { sessionStorage.setItem(DIFF_KEY, JSON.stringify(diff)); } catch {}
      } else {
        try { sessionStorage.removeItem(DIFF_KEY); } catch {}
      }
      setPhase("complete");
      setProgress(100);
      setEta(0);
      window.dispatchEvent(new CustomEvent("unfollowr-dataset", { detail: items }));
      // brief completion state for UX then client-side navigate
      setTimeout(() => {
        try {
          router.push("/results");
        } catch {
          window.location.href = "/results";
        }
      }, 250);
    } catch (err) {
      trackEvent("analysis_error", {
        stage,
        reason: err instanceof Error ? err.name || "Error" : "unknown",
        file_count: files.length,
        total_bytes: realBytes,
      });
      throw err;
    } finally {
      analyzingRef.current = false;
    }
  };

  return (
    <section id="upload" className="mx-auto max-w-[720px] px-6 pb-0">
      <div className="rounded-[20px] border-[1.5px] border-[color:var(--border)] bg-[color:var(--surface)] p-8 shadow-[0_1px_3px_rgba(0,0,0,0.04),0_8px_32px_rgba(0,0,0,0.04)] transition-all duration-300 hover:border-[color:var(--border-strong)] hover:shadow-[0_1px_3px_rgba(0,0,0,0.04),0_12px_40px_rgba(0,0,0,0.06)] md:p-12">
        <div className="mb-6">
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[color:var(--text)] mb-1.5">
            Upload your Instagram export
          </h2>
          <p className="text-sm text-[color:var(--text-muted)]">
            Drop the ZIP Instagram sent you, or the followers and following files inside it
          </p>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            accept(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          className={`cursor-pointer rounded-2xl border-2 border-dashed transition-all duration-200 ${
            drag
              ? "border-[color:var(--primary)] bg-[color:var(--primary-soft)] px-6 py-10"
              : files.length
                ? "border-[color:var(--success)] bg-[color:var(--success-soft)] px-6 py-6"
                : "border-[color:var(--border)] bg-[color:var(--surface-2)] px-8 py-14 hover:border-[color:var(--border-strong)] hover:bg-[color:var(--surface)]"
          }`}
        >
          <input
            ref={inputRef}
            id="file-input"
            type="file"
            multiple
            accept=".zip,.json,.html,.htm,application/zip,application/json,text/html"
            className="hidden"
            onChange={(e) => accept(e.target.files)}
            aria-label="Upload Instagram export files"
          />
          {files.length === 0 ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-[52px] w-[52px] items-center justify-center rounded-[14px] bg-[color:var(--primary-soft)]">
                <Upload size={22} className="text-[color:var(--primary)]" aria-hidden />
              </div>
              <p className="text-base font-medium text-[color:var(--text)] mb-1.5">
                Drop your files here
              </p>
              <p className="text-[13px] text-[color:var(--text-faint)]">
                or click to browse · ZIP, JSON or HTML from Instagram&apos;s export
              </p>
            </div>
          ) : (
            <div className="mx-auto max-w-sm">
              <ul className="space-y-2">
                {files.map((file, index) => (
                  <li
                    key={file.name + index}
                    className="flex items-center gap-2.5 rounded-lg border border-[color:var(--border)] bg-[color:var(--surface)] px-3 py-2 text-[13px] text-[color:var(--text)]"
                  >
                    <FileText size={14} className="shrink-0 text-[color:var(--text-muted)]" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">
                      {file.name || `File ${index + 1}`}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFile(index);
                      }}
                      aria-label={`Remove ${file.name}`}
                      className="flex shrink-0 rounded p-0.5 text-[color:var(--text-faint)] transition-colors hover:bg-[color:var(--surface-2)] hover:text-[color:var(--text)]"
                    >
                      <X size={14} aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-center text-[12px] text-[color:var(--text-faint)]">
                {files.length} file{files.length > 1 ? "s" : ""} selected · click to add more
              </p>
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <Button
            size="md"
            disabled={!ready}
            onClick={async () => await handleAnalyze()}
            className="rounded-lg px-5 py-2 text-sm disabled:opacity-45 disabled:pointer-events-none"
          >
            Analyze
          </Button>
          <Button
            variant="ghost"
            size="sm"
            type="button"
            iconLeft={<Sparkles size={14} className="text-[color:var(--text-muted)]" aria-hidden />}
            onClick={async () => {
              await useSampleFiles(setFiles);
              resetInput();
            }}
            className="rounded-lg px-3 text-[13px] text-[color:var(--text-muted)] hover:text-[color:var(--text)]"
          >
            Try sample files
          </Button>
        </div>

        {error && (
          <p role="alert" className="mt-4 text-sm text-[color:var(--warning)]">
            {error}
          </p>
        )}

        {/* Progress (shown only when analyzing) */}
        {progress > 0 && !error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[color:var(--primary-soft)]"
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ type: "tween", ease: "easeOut", duration: 0.4 }}
              className="h-2 rounded-full bg-[color:var(--primary)]"
            />
          </motion.div>
        )}
        {progress > 0 && phase !== "idle" && (
          <p className="mt-2 text-center text-xs text-[color:var(--text-muted)]">
            {progress}%
            {eta != null && eta > 0 && <> · ~{eta}s remaining</>}
          </p>
        )}
      </div>
    </section>
  );
}

function isSample(file: File): boolean {
  return /_sample\.html$/i.test(file.name);
}

function isZip(file: File): boolean {
  return /\.zip$/i.test(file.name) || /zip/i.test(file.type);
}

// sample files loader (fetches from public/)
async function useSampleFiles(setFiles: (files: File[]) => void) {
  try {
    const [followersRes, followingRes] = await Promise.all([
      fetch("/instagram_followers_sample.html", { cache: "no-cache" }),
      fetch("/instagram_following_sample.html", { cache: "no-cache" })
    ]);
    if (!followersRes.ok || !followingRes.ok) throw new Error("Sample files not found");
    const [followersHtml, followingHtml] = await Promise.all([
      followersRes.text(),
      followingRes.text()
    ]);
    const f1 = new File([followersHtml], "followers_sample.html", { type: "text/html" });
    const f2 = new File([followingHtml], "following_sample.html", { type: "text/html" });
    setFiles([f1, f2]);
  } catch (e) {
    const followersHtml = `<ul><li><a href="https://www.instagram.com/janedoe/">janedoe</a></li></ul>`;
    const followingHtml = `<ul><li><a href="https://www.instagram.com/janedoe/">janedoe</a></li><li><a href="https://www.instagram.com/taylorswift/">taylorswift</a></li></ul>`;
    const f1 = new File([followersHtml], "followers_sample.html", { type: "text/html" });
    const f2 = new File([followingHtml], "following_sample.html", { type: "text/html" });
    setFiles([f1, f2]);
  }
}
