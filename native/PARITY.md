# Ghorba Masri - web vs native parity checklist (2.1)

Status: DONE = works in the native app, MISSING = still to build, WEB-ONLY = deliberately web-only (reason given).

## Screens (web view -> native route)
| Web view | Native | Status |
|---|---|---|
| home | HomeScreen | DONE (hero, prayer mini, shortcuts, feed, sign-in banner) |
| jobs | JobsScreen | DONE (filters, detail, apply, save, report, delete own, job alerts, more, original link) |
| housing | HousingScreen | DONE (filters, detail, photos, contact gate, add, delete, report) |
| services | ServicesScreen | DONE (3-column shortcut grid, both groups) |
| svc (service guides) | SvcScreen | DONE (country chips, list, detail, official links, retry) |
| lang | LangScreen | DONE (units, phrases, quiz, say, flip, retry) |
| prayer | PrayerScreen | DONE (city picker, geo, custom coords, hero countdown, calc settings, qibla compass) |
| map | MapScreen | DONE (tiles, places, Overpass categories, jobs/housing pins, search, my location, add place) |
| news | NewsScreen | DONE (egypt/abroad tabs, gov customization, user items, refresh) |
| cities | CitiesScreen | DONE (shared Q&A, custom cities add/delete, ask/answer/delete/report, open questions) |
| world | WorldScreen | DONE (on-device posts, likes, save, delete, country chips) |
| first30 | First30Screen | DONE |
| country | CountryGuideScreen | DONE |
| scams | ScamsScreen | DONE |
| checklists | ChecklistsScreen | DONE (templates, add/delete item, reset, restore, "% مكتمل" like web) |
| docs | DocsScreen | DONE (CRUD, expiry pills, local reminders) |
| inbox | InboxScreen | DONE (urgent docs, new jobs, interviews, read map, kind toggles, mark all read) |
| apps | AppsScreen | DONE (tracker on job_applications, filters, remind, add/edit/delete) |
| account | AccountScreen | DONE (name, avatar set/remove, my content + delete, password reset, sign out, sign out everywhere, delete account) |
| settings | SettingsScreen | DONE (theme, language, privacy toggles, push card, privacy note, delete profile) |
| more | MoreScreen | DONE (tile grid) |
| saved | SavedScreen | DONE (type tabs, resolve, remove) |
| search | AdvSearchScreen | DONE (normAr groups, scope/country/city/sort, saved searches, history, page hits) |
| support | SupportScreen | DONE (FAQs, feedback form, sent list) |
| tools | ToolsScreen | DONE (guide, tips, expenses, tasks, saved) |
| assistant | AssistantScreen | DONE (POST /functions/v1/assistant, chips, clear, error mapping) |
| admin | AdminScreen | DONE (stats, reports, feedback, users, places, log + app-team housing button) |
| profile | OnboardingScreen(edit) | DONE (all fields, country + city are pick lists) |

## Auth paths
| Feature | Status |
|---|---|
| Google sign-in (Supabase OAuth) | DONE - Chrome Custom Tab + ghorbamasri://auth deep link (same as 1.4); needs a device check |
| Email sign-in | DONE |
| Email sign-up + confirm-email screen | DONE |
| Resend confirmation email | DONE (added in 2.1) |
| Forgot password (recover email) | DONE |
| Sign out | DONE |
| Sign out everywhere | DONE |
| Privacy note modal + full policy/terms links | DONE (added to 2.1: signup form, settings) |
| Facebook sign-in | WEB-ONLY (disabled in the web too: FB_ON = false, provider not enabled) |

## Notifications
| Feature | Status |
|---|---|
| FCM push (new jobs, interviews, doc expiry, city) | DONE - project ghorba-80e84, data-only messages, push_upsert_fcm + push_set_city |
| Huawei / no Play Services | DONE - detected, card explains, local doc reminders still work |
| Test push | DONE |
| Local doc-expiry reminders | DONE |
| Email job alerts (job_alert_subs) | DONE |
| Inbox kind toggles + read state | DONE |

## Cross-cutting
| Feature | Status |
|---|---|
| Offline banner | DONE (2.1) |
| New-version bar | WEB-ONLY (native updates through the store/GitHub release) |
| iPhone "add to Home Screen" hint | WEB-ONLY (iOS Safari only) |
| Arabic/English + light/dark everywhere | DONE |
| timeAgo / prayer 12h keep Arabic like web | DONE (matches web) |
| Share sheet | WEB-ONLY (browser share; native uses the OS share intent where it applies) |

## Still to do for 2.1
- Expat tips section ("نصائح للمغتربين"), native + web, sourced content.
- R8 minified release build.
- Device QA list + final build vc7 / v2.1.

## Live web check (Dec 5, 00:05)
- Tips section opened on the live site (Services -> Tips for expats): renders, sections expand, every item shows its source link. Found and fixed a real bug first: the view used an out-of-scope `esc()` and threw, so the section stayed on "Loading...". Fixed with a local escape helper, build 92, service worker ghorba-v119.
- Native tips screen was already correct (Kotlin escaping).
