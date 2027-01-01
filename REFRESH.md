# Daily refresh: the runbook for whoever runs it

The app's news and jobs stay fresh without a redeploy. A run fetches real items from the sources,
writes them into `live/`, and commits. The site serves those files and the app reads them at runtime.

## Before the first run

Nothing needs to survive between runs except this repo, so start from a clean clone if there is not one:

```
git clone https://github.com/zyadabrahymmrsy467-art/ghorba-masri.git /tmp/ghorba
```

Pushing needs the GitHub token, which is a vault login named `GitHub token ghorba`:
`tools vault write-file --name "GitHub token ghorba" --key password --return-channel whatsapp --json`
returns a path; read the value from that file inside the push command, never print it, and delete the file
after the push. The token can push code and `live/` files, but it cannot push `.github/workflows/*`
(no `workflow` scope), which is why the schedule does not live in GitHub Actions.

## What one run must do

1. Pull first. `git pull --rebase` in the repo clone. Never rewrite history, never force push.
2. Put the nine Jooble keys where the script can read them. One file, outside the repo, mode 600:
   `tools vault write-file --name "Jooble key <CC>" --key password --return-channel whatsapp --json`
   for CC in `EG SA AE DE FR IT BE US AU`, then build `{"eg":"...","sa":"...", ...}` as JSON.
   Never write a key into the repo, a commit, a log or a report.
3. Run it: `JOOBLE_KEYS_FILE=/path/to/keys.json node scripts/refresh-live.mjs`
   Plain Node 20, no dependencies. It writes `live/jobs.json`, `live/news.json` and `live/housing.json`.
   For a news-only correction that should not refresh jobs or housing, run `node scripts/refresh-live.mjs --news-only`; it writes only `live/news.json` and needs no Jooble keys.
3b. Then run `node scripts/refresh-remote.mjs` (keyless, about a minute). It writes `live/remote.json`
   only, and it must run in the same run as the rest so the jobs screen's remote block does not freeze.
   Arbeitnow and Remotive were dropped from the pipeline on 2026-12-22: their terms forbid republishing
   their listings. Do not add them back.
3c. Use the existing `Gemini API key` on the Free Tier only. Do not create a new key, switch projects, or enable billing.
   Fetch its password with `tools vault write-file --name "Gemini API key" --key password --return-channel none --json`; never print or commit it.
   Run `GEMINI_KEY_FILE=/path/to/gemini-key.json node scripts/refresh-world-news.mjs`.
   This writes `live/world-news.json` and updates `live/world-news-cache.json`. Keep the cache between runs
   so existing headline summaries are reused, and delete the temporary key file after the run. Keep one
   batched call per source, never one call per headline. The script hard-caps actual Gemini requests at 20
   per run, counting retries and fallback models, logs the actual request count, and refuses request 21. If
   Gemini returns a quota, billing or rate-limit error, stop without writing either world-news file/cache; do not retry that failure via another model.
3d. Billing check recorded 2026-12-25: searched all mail in the one connected Gmail account for Google Cloud, Google AI Studio, Google Payments, Google Workspace, Gemini API/Generative Language, billing-account setup, and invoice/receipt/payment terms; no billing receipt, invoice, payment confirmation, or billing-setup email was found.
   Google AI Studio marketing mail mentioned paid API keys generically; two Google Cloud Gemini Cloud Assist notices state no charge absent an explicit paid action. A single billing, invoice, or quota-exceeded email means stop this section until Ziad decides.
4. Verify before committing (all live files):
   - exit code 0, and the log line shows sources ok for both files;
   - `live/remote.json`: `generated_at` is minutes old, all 15 countries present with items;
   - `live/jobs.json`: `generated_at` is minutes old, `items` > 100, and the country list includes
     مصر، السعودية، الإمارات، ألمانيا، فرنسا، إيطاليا، بلجيكا، الولايات المتحدة، أستراليا and عن بعد;
     EURES must not appear in `sources` or as an item's source; Spain, the Netherlands, and Greece have no local source until a separately reviewed source is approved;
   - `live/news.json`: `generated_at` minutes old, `items` > 20;
   - `live/housing.json`: `generated_at` minutes old, `items` > 0, and no item carries an image address
     (see the housing rule below);
   - `live/world-news.json`: `generated_at` matches the run, and `live/world-news-cache.json` retains its
     prior unexpired hash entries plus new summaries rather than being replaced with an empty cache.
     If a country has no new practical stories, its recent prior items may stay for up to 7 days, always
     with their original publication dates and links; never carry one past that window or relabel it new.
   - every `sources[].ok` you expected is true, or you can say which source failed and why.
   - Unavailable local Jooble countries may keep their previous Jooble items only while their original `fetched_at` is no more than seven days old. Preserve that timestamp as-is; remove older or missing-timestamp local items and log the affected country. Never keep stale local adverts just to fill a country list.
5. If a whole file's sources all failed, the script keeps the previous file on purpose. Do not commit
   that file; report the failure with the `error` strings from `sources[]`, except that jobs may be written as a pruned snapshot when the seven-day retention rule removes expired cached local items.
6. Commit only `live/`, `world-news-sources.json`, and `scripts/` or `REFRESH.md` if they changed: `live: refresh <UTC date>`, push to `main`.
7. Delete all temporary key files.
8. Wait about 45 s, then confirm the live site serves the new snapshot:
   `curl -s https://zyadabrahymmrsy467-art.github.io/ghorba-masri/live/jobs.json | jq -r .generated_at`
   must equal the new timestamp. Do the same for `live/news.json`.

A data refresh does not need a build bump. `window.GM_BUILD` and the `sw.js` cache name are bumped only
when `index.html`, `sw.js` or another app file changes, so devices pick up the new app code.

## Job-source terms gate

Add a job source only after its own terms have been read and recorded here. Finding a public endpoint, or finding a page that works without a key, is not permission to fetch, retain, or republish its listings. Record the exact source, permitted use, required attribution, and relevant conditions before adding code. Do not replace a rejected source with another unreviewed keyless endpoint.

EURES is not used. Its vacancy disclaimer says job-vacancy data may not be extracted by automated or manual means for further processing or republication; API-style extraction is reserved for EURES partner organisations recognised by a National Coordination Office. Ghorba's status as such a partner has not been established. The general ELA legal notice permits reuse with attribution but makes that subject to additional conditions on individual content, so it does not override the specific portal restriction. Sources checked: [EURES portal and vacancy disclaimer](https://europa.eu/eures/portal/jv-se/home?lang=en) and [EURES legal notice](https://eures.europa.eu/eures-legal-notice_en). Keep the EURES fetcher, cards, and source-status entries removed unless EURES provides terms that permit this use and the required partner eligibility is verified.

## Sources

| What | Source | Notes |
|---|---|---|
| Residence-country news | BOSA (Belgium) | Official Dutch-language federal news RSS. Site reuse terms permit reuse without conditions unless item-specific restrictions are stated; they recommend naming the source and date. Source name, original headline, article link, and the source publication timestamp (`d`, ISO 8601 or null if missing/unparseable) stay in the snapshot. The practical-topic filter keeps only relevant headlines; the feed is narrow public-sector news, so leave Belgium with fewer items rather than padding it. Terms: https://bosa.belgium.be/fr/conditions-dutilisation. Feed: https://bosa.belgium.be/nl/content-feed/news/rss.xml. Checked 2026-12-30. |
| Residence-country news | Ajel (Saudi Arabia) | Public, read-only Ajel News API, filtered to its `economy` section; one no-key request per refresh. Ajel permits app republication and summaries with a clear `صحيفة عاجل` credit and a direct link to each original story. The refresh script preserves the API story URL and `publishedAt` as the item link and `d` date. Over a few runs, watch for commodity-price items outweighing work, wages, and cost-of-living reporting; if that trend holds, tighten only the Saudi source filter. Stand-alone gold-price quotes are not worth keeping, while useful work or cost-of-living reporting can stay. Terms: https://ajel.sa/syndication. API docs: https://ajel.sa/api/agents/docs. Checked 2026-12-30. |
| News | مصراوي | Arabic Egypt-local feed. Its Egypt section (`news_egypt`) or a clear Egypt-related headline is the scope signal; source and original link remain visible. |
| News | Egypt Independent | English RSS; accept exact Egypt category tags or headlines clearly about Egypt or named Egyptian places. |
| News | Daily News Egypt | English RSS; accept exact Egypt category tags or headlines clearly about Egypt or named Egyptian places. |
| Jobs | Himalayas | Remote roles open to residents of each country, keyless. Every card must keep its `applicationLink` and show Himalayas as the source with a visible link; that is the condition of the licence. |
| Jobs | Jooble | One free key per country, 100 requests/day each. Nine countries: EG SA AE DE FR IT BE US AU. Jooble rejects an empty keyword with HTTP 400, so each country sends one broad word. |
| Housing | Immolibero (Germany) | Public API, no key, read-only, documented at https://immolibero.de/schnittstellen. 120 requests a minute. |

## Housing: only places someone could live

The Immobiliero rent feed carries more than flats: parking bays, garages, storage rooms, offices,
surgeries and workshops are all in it, tagged by `property_category`. `scripts/refresh-live.mjs` keeps
only dwellings - a category whitelist (`apartment`, `house`, `room`, `studio` and the like) plus a
title check that drops anything that reads as a garage, parking spot, storage room or business premises
while saying nothing about living in it. A flat that comes with a parking spot or a cellar stays, because
the title also says Wohnung, Haus or Appartement. On 2026-12-24 the feed held 214 rentals: 123 flats,
3 houses, 7 parking bays and 81 commercial units, and 125 of them are dwellings.

## Housing: why only Germany has live listings

Checked in December 2026, one country at a time. Only one source passed:

- **Germany, Immolibero.** They publish the interface themselves, for third-party websites and apps, with no
  key and no registration: `GET /api/v1/listings`. Their rules, taken from that page: at most 120 requests a
  minute, read only, and you may show the title, place, price and the other facts **with a link to the
  listing**. You may not copy, store or show their photos, not even by pointing an `<img>` at their address.
  That is why `live/housing.json` holds facts only and no image field at all. Do not add one.
- **Italy:** no public listings interface. immobiliare.it disallows its search and listing-search pages in
  robots.txt, idealista grants its API only by request and its terms require written permission for
  scraping, subito.it answers automated requests with Access Denied. Nothing usable.
- **France, Belgium, Spain, US, Australia, Saudi Arabia, UAE, Egypt:** the portals (SeLoger, leboncoin,
  Immoweb, Idealista, Zillow, realestate.com.au, Bayut, Property Finder, Aqarmap, OpenSooq) publish no free
  interface for third-party apps. FlatBay's API is for its own white-label customers. HousingFeed advertises
  a free keyless US API but its endpoint answered "sample temporarily unavailable" when tested. Microburbs is
  paid per call.

So the housing section shows portal links for every country and live listings only for Germany. The app says
that in words: for a country without a live feed the banner states there are no live listings and that the
links open the property sites themselves. If a country ever gets a real feed, add it to `housing()` in
`scripts/refresh-live.mjs` the same way and update that banner condition.

## How the app reads them (build 114 and later)

- News: `loadServerNews()` fetches `live/news.json` once an hour, and the items are shown in the Egypt
  news list with their own source name, date and link. The list still refreshes from the feeds directly;
  the snapshot is what keeps it populated when a feed stops answering.
- Jobs: `slLoad('jobs')` appends `live/jobs.json` to the jobs list, drops duplicates by URL, newest first.
- Housing: `loadDE()` still calls Immolibero directly on every visit; if that call fails, it falls back to
  `live/housing.json` and says which run the saved copy is from. Build 116 added that fallback and the
  wording for countries with no live feed.

## Honest behaviour, do not "fix" it

Every item keeps its real source name, link and original date. Nothing is relabelled as new, nothing is
invented, and an empty result stays empty. If a run cannot get fresh items, the app shows older items with
their real dates rather than pretending. `sources[]` inside each JSON file records what worked on that run.
