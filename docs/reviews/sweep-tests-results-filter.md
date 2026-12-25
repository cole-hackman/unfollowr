# Review prompt: `sweep/tests-results-filter`

Review the diff of `sweep/tests-results-filter` against `main` in this
repository. Read `REVIEW.md` first and follow it: start with a count of
findings, cite a file and line and a concrete way each one fails, at most 3
nits.

Goal of the change: the test suite had no flaky or slow test to fix, so this
branch fixes the one untested bug the audit found and puts it under test. The
"#" chip above the results list compared a username's first character with
"#", so it always showed "No results". It now lists usernames that do not
start with a letter. The letter and search filter moved to
`next/lib/resultsFilter.ts` with unit tests. Nothing else was meant to change.

Check each of these yourself:

1. `next/app/results/page.tsx`: for "All" and for every letter chip, with and
   without search text, the list is exactly what it was before (same
   accounts, same order), including a `?letter=` value from the URL that is
   not one of the chips.
2. `next/components/results/AlphaChips.tsx` renders the same 28 chips in the
   same order.
3. `next/lib/resultsFilter.test.ts`: would each test fail if the bug came
   back? Is any behavior of the filter left untested?
4. Run `cd next && npm test` ten times and report any run that differs.

Report anything in the diff that the goal did not call for.
