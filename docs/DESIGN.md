# Design principles

Sources: `next/app/globals.css`, `next/components/`, `next/app/results/`, and
the home and results pages viewed at desktop width and 375px. "(assumed
2026-12-24)" marks a default those do not settle; Cole can change it.

- **Feel, and reference products:** a calm, light utility: one job per screen,
  plain wording, lots of space. No outside
  reference product; the current home and results pages are the reference
  (assumed 2026-12-24).
- **Type, color, spacing, components:** color and radius tokens are in
  `:root` in `next/app/globals.css` (`--primary #2563EB`; amber, green and red
  for warning, success and danger). DM Sans. Components are in
  `next/components/ui/` and `next/components/results/`; icons are
  `lucide-react`. Some older markup (header, confirm dialog, privacy page)
  uses literal colors. Use the tokens in new work.
- **Required states:**
  - Upload: idle, files chosen, progress, and an error that says which list is
    missing and what to upload (`next/components/UploadCard.tsx`).
  - Results: an empty state that says why and offers a way out
    (`next/components/results/EmptyState.tsx`).
  - Marking and bulk-keeping can be undone. Deleting the snapshot cannot.
  - Known gap: a single JSON or HTML file leaves the progress bar part way with
    no message while the card waits for the second file.
- **Mobile and accessibility minimums:** home and results have no sideways
  scroll at 375px. Icon-only buttons have `aria-label`; errors use
  `role="alert"`. Light theme only; dark mode is not planned (assumed
  2026-12-24). The target is WCAG 2.1 AA (assumed 2026-12-24); contrast has not
  been checked against it.
- **Never do:** ask for an Instagram password; word anything as if the app
  unfollows for the user; show an "access denied" page for admin paths
  (decision 9).
