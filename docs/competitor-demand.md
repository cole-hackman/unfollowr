# What people ask InstagramUnfollowers for

Research only, read 2026-12-25. Source: the issue tracker of
[davidarroyo1234/InstagramUnfollowers](https://github.com/davidarroyo1234/InstagramUnfollowers)
(5,160 stars, 459 forks that day). No code was copied and nothing here is
approved work. An earlier look at its code is in
`docs/instagramunfollowers-evaluation.md`.

**Read:** all 49 open issues and the 50 most recently created closed ones, 99
in total. Each issue is counted once, under its main theme. 26 are spam, empty or
off-topic (8 open, 18 closed) and one is a developer question (#201), which
leaves **72** real complaints and requests. Grouping is a judgement from the
title, the body and the comments.

**The limits of this:** these are people willing to paste code into a browser
console. They are not a sample of Unfollowr's visitors, and small counts (1 to
5) are weak evidence.

| Theme | Issues | Open | Closed | Comments | Unfollowr |
|---|--:|--:|--:|--:|---|
| Scan fails, stalls or finishes empty | 17 | 5 | 12 | 100 | Does not apply |
| Wrong or incomplete results | 9 | 7 | 2 | 27 | Yes |
| Instagram warnings, logouts and rate limits | 8 | 3 | 5 | 46 | Yes, by design |
| Select all is disabled | 7 | 7 | 0 | 26 | Yes |
| Setup, access and interface problems | 7 | 1 | 6 | 32 | Does not apply |
| Unfollowing fails or does not stick | 6 | 4 | 2 | 10 | No, and a settled non-goal |
| Followers' side: fans, removing followers, blocking | 5 | 5 | 0 | 8 | Partly |
| Filters and more context per account | 5 | 4 | 1 | 15 | Mostly no |
| Keep list (whitelist) | 4 | 2 | 2 | 4 | Mostly yes |
| Other platforms and cleanup | 2 | 2 | 0 | 4 | No |
| Who unfollowed me since last time | 1 | 1 | 0 | 3 | Yes |
| Pending follow requests | 1 | 0 | 1 | 3 | Partly |

## What stands out

1. **34 of 72 (47%) are about scanning Instagram itself**: scans that fail,
   account warnings, and wrong results. Unfollowr's use of the official export
   avoids the first two entirely.
2. **Accuracy is a trust issue.** False "doesn't follow you back" results brought
   people to say the tool was broken. The same failure here would come from a
   partial export, which the app does not currently detect.
3. **Seven reports are one disabled checkbox.** Selecting everything matters to
   people clearing a long list.
4. **The requests Unfollowr could still serve from the export** are small: keep
   the current selection or paste a keep list (#296, #189), and filter by when
   the follow happened (#231).
5. **Bulk unfollowing, removing and blocking** recur, and stay out of scope.

## Themes in detail

### Scan fails, stalls or finishes empty (17)

The scan stops part way on large accounts, ends at 100% with nothing listed, or breaks when Instagram changes a private endpoint. #322 traces one outage to a retired query hash; #364 reports crashes above 12,000 followers.

- Open (5): [#364](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/364), [#357](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/357), [#126](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/126), [#116](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/116), [#110](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/110)
- Closed (12): [#376](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/376), [#367](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/367), [#365](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/365), [#339](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/339), [#338](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/338), [#336](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/336), [#332](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/332), [#328](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/328), [#327](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/327), [#322](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/322), [#321](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/321), [#209](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/209)
- Unfollowr: **Does not apply.** There is no scan: lists are parsed from the export file in `next/lib/parse/instagram.ts`. The equivalent risk is an export format change or a bad file; unreadable files get a message (`next/components/UploadCard.tsx`). Known gap, already in `docs/DESIGN.md`: a single JSON or HTML file leaves the progress bar part way with no message.

### Wrong or incomplete results (9)

People who do follow back are listed as non-followers (#353, #343, #380), or non-followers are missing (#273, #98).

- Open (7): [#380](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/380), [#360](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/360), [#353](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/353), [#285](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/285), [#273](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/273), [#236](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/236), [#98](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/98)
- Closed (2): [#343](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/343), [#337](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/337)
- Unfollowr: **Yes.** Both complete lists are compared in `analyze()` in `next/lib/parse/instagram.ts`; deleted accounts are dropped. Results are as old as the export. A partial export (a date range other than "All time") would still produce wrong results, and the app does not detect that.

### Instagram warnings, logouts and rate limits (8)

Automated-behaviour warnings, forced logouts and email-change prompts. #347 is the maintainer's central thread; #99 and #211 ask to pause or limit scans.

- Open (3): [#347](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/347), [#277](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/277), [#99](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/99)
- Closed (5): [#342](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/342), [#340](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/340), [#333](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/333), [#330](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/330), [#211](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/211)
- Unfollowr: **Yes, by design.** Nothing contacts Instagram, so nothing can trigger a warning. Stated on the home page in `next/components/Timeline.tsx` and `next/lib/faq.ts`.

### Select all is disabled (7)

The checkbox stays disabled because the progress bar never quite completes. Seven separate open reports.

- Open (7): [#307](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/307), [#253](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/253), [#234](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/234), [#186](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/186), [#160](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/160), [#140](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/140), [#139](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/139)
- Closed (0): none
- Unfollowr: **Yes.** `selectVisible()` in `next/app/results/page.tsx` selects every row that matches the current filters.

### Setup, access and interface problems (7)

Pasting code into the browser console fails or is blocked by a warning (#192, #244), the site is down (#202), or buttons cannot be reached (#265, #298, #210).

- Open (1): [#210](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/210)
- Closed (6): [#298](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/298), [#265](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/265), [#244](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/244), [#204](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/204), [#202](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/202), [#192](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/192)
- Unfollowr: **Does not apply.** No console or bookmarklet: drop a ZIP on the page (`next/components/UploadCard.tsx`).

### Unfollowing fails or does not stick (6)

The tool says it unfollowed people but the accounts are still followed, or the queue fails. #151 asks to keep the list after unfollowing.

- Open (4): [#270](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/270), [#252](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/252), [#151](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/151), [#119](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/119)
- Closed (2): [#361](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/361), [#258](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/258)
- Unfollowr: **No, and a settled non-goal** (`README.md`, `docs/PRODUCT.md`): Unfollowr never unfollows for the user. It opens profiles and lets the user mark them as unfollowed; marks persist (`next/app/results/page.tsx`, `next/lib/savedLists.ts`), which covers #151.

### Followers' side: fans, removing followers, blocking (5)

See who follows you that you do not follow back (#311, #373), and remove or block followers (#309, #105, #118).

- Open (5): [#373](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/373), [#311](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/311), [#309](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/309), [#118](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/118), [#105](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/105)
- Closed (0): none
- Unfollowr: **Partly.** The "Your fans" and "Mutuals" tabs list them (`next/app/results/page.tsx`). Removing or blocking is not offered; it is automation, a non-goal.

### Filters and more context per account (5)

Private-only filter (#274), follower and following counts (#237), exclude close friends (#227), skip recent follows (#231), flag accounts with no profile picture (#193).

- Open (4): [#274](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/274), [#237](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/237), [#231](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/231), [#227](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/227)
- Closed (1): [#193](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/193)
- Unfollowr: **Mostly no.** Rows show when the follow happened and there is a guess at creators and brands (`next/lib/likelyPublic.ts`, `next/app/results/page.tsx`), but no filter by follow date. Private status, counts and pictures are not in the followers and following files. Close friends are not parsed.

### Keep list (whitelist) (4)

Add many accounts at once or paste a list (#296, #189); save the list between runs (#198, #208).

- Open (2): [#296](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/296), [#189](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/189)
- Closed (2): [#208](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/208), [#198](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/198)
- Unfollowr: **Mostly yes.** The list persists (`next/lib/savedLists.ts`) and likely creators and brands can be kept in one tap (`keepAllLikely()` in `next/app/results/page.tsx`). Not available: keep the current selection, paste a list, export or import the list.

### Other platforms and cleanup (2)

The same for Threads (#144, three comments); bulk-remove old likes (#223).

- Open (2): [#223](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/223), [#144](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/144)
- Closed (0): none
- Unfollowr: **No.** Threads is planned after TikTok (`docs/PRODUCT.md`), blocked on real exports. Likes are out of scope.

### Who unfollowed me since last time (1)

Save the followers list and compare on the next run.

- Open (1): [#203](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/203)
- Closed (0): none
- Unfollowr: **Yes.** `next/lib/snapshot.ts` and `next/components/results/DiffBanner.tsx`.

### Pending follow requests (1)

Cancel every request still waiting. The most reactions of any issue read (4).

- Open (0): none
- Closed (1): [#230](https://github.com/davidarroyo1234/InstagramUnfollowers/issues/230)
- Unfollowr: **Partly.** The "Requests sent" tab lists them (`parseExtras()` in `next/lib/parse/instagram.ts`, `next/app/results/page.tsx`). Cancelling is left to the user.

### Left out (27)

Spam, empty or off-topic: #392, #391, #390, #389, #388, #387, #386, #385, #366, #358, #335, #334, #317, #316, #310, #305, #284, #257, #254, #251, #250, #249, #246, #238, #235, #228.
Developer question: #201.
