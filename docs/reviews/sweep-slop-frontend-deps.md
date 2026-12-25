# Review prompt: `sweep/slop-frontend-deps`

Review the diff of `sweep/slop-frontend-deps` against `main` in this
repository. Read `REVIEW.md` first. Start with a count of findings; cite a
file and line and a concrete way each one fails.

Goal of the change: remove npm packages nothing imports any more
(`chart.js`, `react-chartjs-2`, `framer-motion` in `next/`) and the root
`package.json` and `package-lock.json`, whose only entry was `shadcn`.
Nothing the build, the tests or a deploy uses may disappear.

Check each of these yourself:

1. No file under `next/` imports the three packages, and no config or script
   needs them.
2. `next/package-lock.json` only loses entries: nothing was added and no
   remaining package changed version. `npm ci` in `next/` succeeds.
3. Nothing reads the root `package.json` or lockfile: workflows,
   `scripts/check.sh`, `.claude/`, docs that tell someone to run npm at the
   repository root, a `components.json` for shadcn.
4. `bash scripts/check.sh` passes.
5. The README change only drops Chart.js from the stack table.

Report anything in the diff that the goal did not call for.
