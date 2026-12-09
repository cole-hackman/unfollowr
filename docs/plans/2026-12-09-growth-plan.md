# Unfollowr growth plan (2026-12-09)

## Recommendation

**Build the parser foundation next: accept the Instagram ZIP directly, read every part of the export,
keep the follow timestamps, and lock it down with fixture tests.** Today the parser in
`next/components/UploadCard.tsx` stops at the first non-empty followers file. Large accounts get their
followers split across `followers_1.json`, `followers_2.json`, … ([safe-unfollow docs][su]), so those users
see an inflated "don't follow back" list. That is a correctness bug in the one thing the product does.
The same work also unlocks the rest of the roadmap: one tested parser module can take a second
Instagram snapshot (unfollower history, the #1 feature competitors have that Unfollowr lacks), a TikTok
export (the best next platform), and an AI-connector widget (which would reuse the browser parser). It
touches no settled decision, needs no new service, and stays inside the "never leaves your device" promise.
Effort: about 2–3 days.

## How it works today (what this plan is grounded in)

- **All parsing is in the browser.** `UploadCard.tsx` reads the chosen files with `File.text()`.
  `parseFollowers`/`parseFollowing` read the JSON `string_list_data[].href/value` or regex-scrape the HTML.
  They compute two set differences and put them in `sessionStorage`. `app/results/page.tsx` renders
  three tabs from that.
- **The server never sees the export.** `wsgi.py` serves only `analytics_api.py`: one `POST /api/analytics/event`
  (counts and export format for `analysis_run`) and four admin GETs. Decision 7 removed the old upload surface
  from the shared B1 on purpose, and the README non-goals rule out login, scraping, automation, unfollowing for
  the user, accounts and server-side history.
- **Gaps found while reading the code:**
  1. Multi-part followers files: only the first is read (bug above). `parseFollowing` has the same pattern.
  2. No ZIP support. Users must unzip and pick two files; Instagram delivers a ZIP.
  3. `timestamp` on every entry is discarded, so there are no follow dates and no history.
  4. The Mutuals tab says the export can't list mutuals. It can: following ∩ followers.
  5. "Mark as unfollowed" is lost on tab switch (`applyMark` never writes `sessionStorage`), already noted in
     `docs/instagramunfollowers-evaluation.md`.
  6. Segmentation (`lib/classify.ts`), `StatusPie`, `HeuristicChips` and the AI assistant components are not
     rendered anywhere. The README "Features" list claims segmentation and charts that the live site doesn't show.
  7. No parser tests (README "What I'd do next" #1). Instagram's following.json now puts the username in `title`,
     not `value` ([safe-unfollow][su]; [unfollowtool][ut-files] dates the change differently). The current code
     still works only because it falls back to `href`.
  8. Analytics hash IPs with unsalted SHA-256 (`lib/postgres_analytics.py:77`), which can be reversed by
     brute force over IPv4, and set a one-year `unfollowr_sid` cookie, while the site says "Data never stored".
     Small, but it is exactly what a privacy-first competitor would point at.
- **Scale:** about 2,000 users all-time and 278 analyses in 28 days (README, Aug 2026).

## 1. More platforms

Sources were mostly vendor guides; Meta, TikTok and X help pages are JavaScript-rendered and didn't load
for our fetcher, so official file layouts are unconfirmed unless stated.

| Platform | Followers + following in export? | Fields | Request / wait | Our analysis possible? | Sources |
|---|---|---|---|---|---|
| **TikTok** | Yes, "Follower list" and "Following list" | Username + date, no user ID | Settings › Privacy › Personalization and data › Download your data; TXT or JSON; 1–4 days, up to 30 | Yes, by username. Reported ~10k cap on followers (vendor claim, unverified) | [TikTok dev docs][tt-dev], [takeoutday][tt-guide], [listdiff][tt-ld] |
| **Threads** | Likely: `followers_and_following.json` (numbered when long) | Username + timestamp (unverified) | Via Instagram export or threads.com; up to 30 days | Likely, and likely the same `string_list_data` family as Instagram | [takeoutday][th-guide]; [Meta help][th-help] didn't load |
| **X** | Yes: `follower.js`, `following.js` | Numeric `accountId` + link only, no handle, no date | help.x.com (403 for us); ~24 h to "a few days", sources disagree | Only IDs. Showing who they are needs the X API (paid, [TechCrunch][x-tc]) or the user clicking each link | [gist][x-gist], [X API][x-api] |
| **Bluesky** | CAR export has only your follows (as DIDs) | DID + createdAt (unverified) | Instant | Followers come from the **public** `getFollowers` API, no auth | [atproto][bs-export], [endpoints][bs-api] |
| Facebook | "Following and followers" category exists | Unverified | ZIP, HTML/JSON | Weak fit: friends are mutual | [JoA 2018, stale][fb] |
| Snapchat, LinkedIn | Friends/connections are mutual | — | — | Little to compute | [redact][sc], [LinkedIn help][li] |
| YouTube, Pinterest, Twitch | No subscriber/follower list found | — | — | No | [Google][yt], [Pinterest][pin], [Twitch][tw] |

**Demand:** TikTok has paid unfollower apps (TikUnfollow, $3.99/week to $39.99/year, [App Store][tt-app])
and export-based web checkers ([unfollowtool/tiktok][ut-tt], [listdiff][tt-ld]). X demand is highest, but
API costs have killed tools ([unfollr blog, vendor][x-blog]). Bluesky demand is moderate (extensions,
[Circleboom][bs-cb]).

**Ranking (demand × feasibility under the export-only, no-login rule):** 1. TikTok, 2. Threads,
3. X, 4. Bluesky. Facebook, Snapchat, LinkedIn, YouTube, Pinterest and Twitch are not worth building.

**Settled-decision conflicts:**
- X: the only way to show handles is the X API, which breaks "no API" (README non-goals) and costs money.
  Don't build X unless it ships as "IDs + open link" only, which is a poor result.
- Bluesky: needs network calls from the browser to Bluesky's public API. The README non-goal is about
  Instagram, but the pitch is "no API". That's Cole's call, not something to slide in.

**Shared code vs restructuring.** The set-difference logic and the results page are platform-neutral. What
must change:
- Pull the parsers out of `UploadCard.tsx` into `next/lib/parse/` with one interface:
  `parse(files) → { platform, followers: Entry[], following: Entry[], extras }` where
  `Entry = { username, href?, followedAt? }`.
- One detector per platform that recognises its archive by paths inside the ZIP. Instagram and Threads can
  share the `string_list_data` reader (with `title` → `value` → `href` fallback).
- TikTok needs its own TXT/JSON reader. Tests: one sanitized fixture per known layout.
- The results page needs a `platform` field for profile URLs (it hard-codes `instagram.com/`) and copy.

**Recommendation:** after the parser foundation, add **TikTok** (about 2 days once a real export is in hand)
and **Threads** (about 1 day, if a sample confirms the Instagram shape). Get one real export of each first;
the layouts above are vendor-reported. Skip X and Bluesky for now.

## 2. AI connectors

**Who supports third-party connectors today:**
- **Claude:** remote MCP custom connectors on all plans (Free limited to one, per [Anthropic][cl-custom];
  a search snippet of the FAQ said Free has none, so this is unverified). Directory submission at
  `claude.ai/directory/manage` ([submission][cl-sub]). Interactive UI in chat via MCP Apps, including the
  mobile apps ([MCP Apps][cl-apps]).
- **ChatGPT:** Apps SDK built on MCP; directory renamed "Plugin directory" in July 2026 (search snippet,
  unverified). Submission needs a verified org, privacy policy, terms and support URLs, and allows authless
  servers ([OpenAI][oa-sub]).
- **Gemini:** custom MCP servers in "Connected Apps", US, 18+, English only, added on web ([Google][gem]).
- **Microsoft Copilot:** MCP connectors for Microsoft 365 Copilot (admin-deployed); nothing found for consumer
  Copilot (unverified).
- **Meta Muse:** a real product, Meta's personal AI agent, announced 2026-09-08, US only ([Meta][muse]).
  Meta's post mentions no MCP or developer access. A "Muse Connector Platform" is reported only by third
  parties ([Parallel][muse-p], [CryptoBriefing][muse-cb]): unverified, least mature target.

**What the connector would expose.** Minimal, authless, no user state:
- `get_export_instructions()` returns the steps for a followers-and-following JSON export.
- `open_analyzer({ focus? })` opens an MCP App widget. The widget uses the same browser parser, so the file is
  read inside the chat's iframe. It declares no `connectDomains`, so it can't send the file anywhere, and it
  shows the lists inside the widget. The model sees only a fixed sentence, plus counts if the user clicks
  "share counts" ([MCP Apps spec][mcp-spec]: `content` is for the model, UI data is separate).

**How the file gets to the API: it shouldn't.** Both official upload paths send the raw export to the
developer's server:
- Claude's files extension (beta, directory-only) uploads it to your presigned URL ([Claude files][cl-files]).
- ChatGPT's `openai/fileParams` hands your server a download URL ([OpenAI reference][oa-ref]).
Either one **conflicts with decision 7** (no upload surface on the shared B1) and with the README's
"no upload endpoint" promise. Don't plan around them.

**Auth and privacy:**
- No OAuth is needed: both Claude and OpenAI allow authless connectors for tools that don't act on a user
  account ([Claude auth][cl-auth], [OpenAI][oa-sub]).
- The real privacy issue is follower usernames, which are other people's personal data. If they reach the
  model, they sit in the vendor's chat history, and on ChatGPT consumer plans they may be used for training
  ([OpenAI help][oa-priv]). So by default, never return usernames to the model.
- Claude's directory policy forbids collecting extra conversation data, even for logging
  ([policy][cl-policy]), so the tool calls must not be logged with arguments.

**What the AI can't do.** It cannot request the export for the user. The export is started by the logged-in
user in Accounts Center. Meta's Data Portability API only pushes data to registered, approved destinations'
servers, and Instagram support isn't stated ([Meta DP][meta-dp]). The assistant can only give instructions,
which the site already does.

**Infra:** an `/mcp` route on `api.unfollowr.app` needs no DNS change. It does add a server route on the
shared B1, which decision 7 kept to the analytics blueprint. It's small and stateless, but it needs Cole's
OK, and `tests/test_wsgi.py` pins the served routes. The widget HTML could live on the Static Web App instead.

**Distribution evidence is weak:** no usage data for small tools in either directory. Bloomberg reported
lagging results for ChatGPT's app store ([Bloomberg, Mar 2026][bb]).

**Recommendation: later, with a half-day spike first.** Everything depends on one unverified thing: whether
a file picker or drag-and-drop works inside the Claude and ChatGPT widget iframes, especially on mobile. Run
that spike after the parser foundation lands, since the widget reuses it. If the picker works, ship to the
Claude directory (authless, lowest friction), then ChatGPT. If it doesn't, drop the idea. A connector that
only links to the site adds nothing.

## 3. Features and competitors

| Competitor | Input | Notable features | Pricing | Trust notes | Source |
|---|---|---|---|---|---|
| unfollowtool.com | Export ZIP | Diff vs earlier result, history backup, IG/TikTok/X/FB, 12 languages, Android app | Free, ads after consent | Claims in-browser | [site][ut] |
| safeunfollow.app | Export ZIP | Pending requests, follow dates, 1M-account tested, phone-first | Free; one-time "Pro" pass for file export (price not captured) | AGPL open source, analytics opt-out | [site][sua] |
| theunfollower.com | Export ZIP ≤200 MB | Trusted/VIP lists, export diff, broken-ZIP repair | Free + donations | "Never uploaded" vs FAQ "not stored": contradictory | [site][tu] |
| unfollow-checker.com | Export ZIP | Diff, deactivated badges, 25 languages, iOS | $2.99 one-time for full list | Paid unlock sends results to server for email | [site][uc] |
| igaudit.app | Export ZIP | Nearly identical to Unfollowr | "Try it free" | Upload vs local not stated | [site][iga] |
| keywordseverywhere checker | Export ZIP/files | Follow dates, snapshot diff | Free | Claims never uploaded | [page][kwe] |
| owlstat.io | Export ZIP | Diff, email reminder, agency tier | Free / paid tier | Logs list lengths | [page][owl] |
| igunfollowtracker.com | Username lookup or ZIP | Health score | Free | "Auto-deleted" implies upload | [site][igt] |
| unfollowgram.com | — | Site "unavailable"; separate iOS app | iOS IAP to $69.99/yr (snippet) | Input unverified | [site][ug] |
| igunfollowerstracker.com | — | Domain parked/failed | — | Unverified | — |
| InstagramUnfollowers (GitHub) | Console script in logged-in session | Live scan, whitelist, **bulk unfollow** | Free, MIT | "Use at your own risk"; automated access | [repo][iu] |
| FollowMeter (iOS) | **Instagram login** | Ghost followers, blockers, story viewers | $3.99/wk, $23.99/yr (varies by region) | Tracking privacy label; logout complaints | [App Store][fm] |
| Reports+ (iOS) | Login (per reviews) | Batch unfollow, multi-account | $4.99–$59.99 lifetime | Billing and logout complaints (anecdotal) | [App Store][rp] |
| FANS (iOS) | Export ZIP | Deactivated detection | $4.99–$9.99 unlock | Weekly-billing complaints (anecdotal) | [App Store][fans] |
| TikUnfollow (iOS) | TikTok export | TikTok unfollowers | $3.99/wk–$39.99/yr | "Data not collected" | [App Store][tt-app] |

Prices and features are from vendor pages and App Store listings as fetched on 2026-12-09. Several
competitor pages failed to load (noted above). The newest Unfollowr competitors are all export-based, no-login
web tools, so "no login, never uploaded" no longer sets it apart on its own.

**Trust and ToS problems to position against** (sources older than a year are marked as such):
- **Login-based apps** (FollowMeter, Reports+) ask for the thing Instagram's Terms say not to hand over.
  The Terms bar soliciting or using other users' login credentials and collecting information in unauthorized
  ways (quoted via search snippet; the live page didn't load: [Terms][ig-tos]). Instagram's help says giving a
  password to a third-party app puts the account at risk ([help][ig-pw]). Reviews of both apps mention forced
  logouts and suspicious-activity emails (anecdotal).
- **Console scripts and private-API tools** (InstagramUnfollowers) automate a logged-in session. Same Terms
  clause. No enforcement against that project was found.
- **History:** Instagram purged third-party-app activity in 2018 ([TechCrunch][tc18]). Credential-stealing
  "follower" apps were removed from the stores ([Trend Micro][tm], [ESET 2017][eset]). These are old, and none
  name a current competitor.
- **"Never uploaded" claims that contradict themselves** (theunfollower, unfollowertrackers) or imply upload
  (igunfollowtracker). This is the clearest opening: make Unfollowr's claim *checkable*. The repo is already
  public but has no license; add one and a "verify it yourself" section (go offline and it still works; the
  network tab shows no upload).
- **Paywall complaints** in this category (FANS, Reports+) support staying free with no subscription.

**Features worth adding to the Instagram product** (all possible from the export, no login):
1. ZIP drop + all parts + follow dates + fixtures: the foundation, fixes the bug (2–3 days).
2. **"Who unfollowed you since last time"**: save a snapshot in `localStorage` and/or as a downloadable file,
   then diff the next export. This is the product's name and the most common competitor feature. It's local
   only, so it doesn't conflict with "no server-side history" (2–3 days).
3. Real mutuals list, persisted marks, and a keep list, using the localStorage approach from
   `docs/instagramunfollowers-evaluation.md` (1 day).
4. Extra lists from the same folder: pending follow requests you sent, recently unfollowed profiles
   (with dates) ([unfollowtool][ut-files]). 1 day once fixtures exist.
5. Trust package: license, a "verify it yourself" page, salted IP hashing, and README claims that match the
   live UI (either render segmentation or remove the claim) (1 day).
6. Pagination or virtualization for large lists, since 5k animated cards is slow (half a day).
7. Later: translations. Competitors ship 12–25 languages; worth it only if analytics show non-English traffic.

**Off-limits** (need a login or the API): bulk unfollow, blocked-by, ghost followers, story viewers, live alerts.

## Roadmap

| When | Item | Effort | Needs Cole? |
|---|---|---|---|
| **Now** | Parser foundation: `next/lib/parse/`, ZIP input, all parts, `title`/`value`/`href` fallback, timestamps, fixture tests in CI | 2–3 d | No |
| Now | Quick fixes: mutuals list, persist marks, keep list, pagination | 1–1.5 d | No |
| Now | Trust package: license, verify-it page, salted IP hash, README matches live UI | 1 d | License choice |
| **Next** | Snapshot diff: "unfollowed you / new followers since last export" (local only) | 2–3 d | No |
| Next | Extra lists: pending requests, recently unfollowed | 1 d | No |
| Next | TikTok support | ~2 d | A real export |
| Next | Threads support | ~1 d | A real export |
| **Later** | AI connector spike (file picker in widget iframe) → Claude directory if it works | 0.5 d spike, ~3 d to ship | Yes: `/mcp` route on shared B1 |
| Later | Translations (top 3 languages by traffic) | 2 d | No |
| Not planned | X (needs paid API), Bluesky (public API, breaks "no API" pitch), bulk unfollow, server uploads | — | Would reverse a settled decision |

Nothing here needs a bigger App Service plan, a new paid service, or writes to user data. The only
backend change is the optional `/mcp` route; everything else is frontend on the Static Web App.

## Open questions only Cole can answer

1. **AI connector route:** may a stateless `/mcp` route be added to `unfollowr-api` on the shared B1?
   Decision 7 kept the server to the analytics blueprint.
2. **Bluesky / any third-party API:** does "no API" mean "no Instagram API" or "no network calls about the
   user's graph at all"?
3. **Money:** stay free with no ads? Competitors charge $2.99 one-time or run weekly subscriptions. A paid
   tier would need a payment provider, which is a new service.
4. **Test exports:** can you request your own TikTok and Threads exports (and a fresh Instagram one) so the
   fixtures are real, then sanitize them?
5. **License:** MIT or AGPL for the public repo? AGPL matches safeunfollow and stops closed forks; MIT is simpler.
6. **Segmentation:** render the heuristic segments in the live UI, or drop the README claim?
7. **Analytics:** set `ADMIN_SECRET` (already in STATE "Next") so the platform and language demand questions
   can be answered from real data rather than guesses.

<!-- sources -->
[su]: https://github.com/ignromanov/safe-unfollow/blob/main/docs/instagram-export.md
[ut-files]: https://www.unfollowtool.com/blog/instagram-data-export-files-explained.html
[tt-dev]: https://developers.tiktok.com/doc/data-portability-data-types
[tt-guide]: https://takeoutday.org/guides/how-to-export-tiktok-data
[tt-ld]: https://listdiff.com/learn/who-doesnt-follow-me-back-tiktok
[tt-app]: https://apps.apple.com/us/app/-/id6502881754
[ut-tt]: https://www.unfollowtool.com/tiktok/
[th-guide]: https://takeoutday.org/guides/how-to-export-threads-data
[th-help]: https://help.threads.com/259803026523198/
[x-gist]: https://gist.github.com/lucahammer/8926670370d7a404d5a95ddcca1ac724
[x-api]: https://docs.x.com/x-api/users/get-followers.md
[x-tc]: https://techcrunch.com/2025/08/22/x-pulls-the-ability-to-like-and-follow-from-its-developer-apis-free-tier
[x-blog]: https://www.unfollr.com/blog/best-twitter-unfollower-trackers-2026
[bs-export]: https://atproto.com/blog/repo-export
[bs-api]: https://endpoints.bsky.app/
[bs-cb]: https://circleboom.com/blog/how-to-see-who-is-not-following-you-back-on-bluesky/
[fb]: https://www.journalofaccountancy.com/issues/2018/oct/download-your-facebook-data/
[sc]: https://redact.dev/blog/snapchat-data-download
[li]: https://www.linkedin.com/help/linkedin/answer/50191
[yt]: https://developers.google.com/data-portability/schema-reference/youtube
[pin]: https://help.pinterest.com/en/article/download-your-pinterest-data
[tw]: https://legal.twitch.com/legal/privacy-choices
[cl-custom]: https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp
[cl-sub]: https://claude.com/docs/connectors/building/submission.md
[cl-apps]: https://claude.com/docs/connectors/building/mcp-apps/design-guidelines.md
[cl-files]: https://claude.com/docs/connectors/building/files.md
[cl-auth]: https://claude.com/docs/connectors/building/authentication.md
[cl-policy]: https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy
[oa-sub]: https://developers.openai.com/apps-sdk/deploy/submission
[oa-ref]: https://developers.openai.com/apps-sdk/reference
[oa-priv]: https://help.openai.com/en/articles/12503483-apps-in-chatgpt-and-the-apps-sdk
[gem]: https://support.google.com/gemini/answer/17209137?hl=en
[muse]: https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/
[muse-p]: https://parallel.ai/articles/meta-muse-custom-integrations
[muse-cb]: https://cryptobriefing.com/meta-muse-developer-connector-api-access/
[mcp-spec]: https://github.com/modelcontextprotocol/ext-apps/blob/main/specification/2026-01-26/apps.mdx
[meta-dp]: https://developers.facebook.com/documentation/data-portability/onboarding-guide
[bb]: https://www.bloomberg.com/news/articles/2026-03-30/openai-s-chatgpt-app-store-took-aim-at-apple-but-results-lag-so-far
[ut]: https://unfollowtool.com
[sua]: https://safeunfollow.app
[tu]: https://theunfollower.com
[uc]: https://unfollow-checker.com/
[iga]: https://igaudit.app/instagram-unfollow-tracker
[kwe]: https://keywordseverywhere.com/tools/instagram-unfollowers-checker/
[owl]: https://owlstat.io/instagram-unfollowers/
[igt]: https://igunfollowtracker.com/
[ug]: https://unfollowgram.com
[iu]: https://github.com/davidarroyo1234/InstagramUnfollowers
[fm]: https://apps.apple.com/us/app/-/id651309421
[rp]: https://apps.apple.com/us/app/id1485509764
[fans]: https://apps.apple.com/app/id6743733024
[ig-tos]: https://help.instagram.com/581066165581870
[ig-pw]: https://help.instagram.com/263751177667145
[tc18]: https://techcrunch.com/2018/11/19/instagram-fake-followers/
[tm]: https://www.trendmicro.com/vinfo/us/security/news/mobile-safety/InstaAgent-App-Proves-that-Social-Media-View-Scam-is-Still-Effective
[eset]: https://www.welivesecurity.com/2017/03/09/new-instagram-credentials-stealers-discovered-google-play/
