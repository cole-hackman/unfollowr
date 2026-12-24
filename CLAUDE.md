# Unfollowr

State file: `STATE.md`. Decisions: `docs/decisions.md`.

Read before changing behavior: `docs/PRODUCT.md`, `docs/DESIGN.md`,
`docs/SECURITY.md`. Review rules: `REVIEW.md`. To check a change:
`.claude/skills/verify/SKILL.md`.

## Ship policy (approved by Cole 2026-12-09)

May do without asking:
- Open PRs and merge them to `main` (Cole, 2026-12-09: "don't ask
  permission to merge"). If CI exists, it must be green first.
- Deploy to `unfollowr-api` (App Service) and `unfollowr-web` (Static Web App).
- Verify on the live URLs: `https://www.unfollowr.app`, `https://unfollowr.app`,
  `https://api.unfollowr.app`.

Ask first:
- DNS changes at name.com.
- Deleting any Azure or Render resource.
- Touching anything in `rg-tracktoolkit` (shared with tracktoolkit).
- Writing to the Neon database.
