# Architecture

> Ukrainian version: [ARCHITECTURE_ua.md](ARCHITECTURE_ua.md)

A short guide to the code: how it is organized, why, and where to add new things. Read it before changing the app.

**Contents**

1. [Principles](#principles)
2. [Project structure](#project-structure)
3. [Layers and dependencies](#layers-and-dependencies)
4. [Data model](#data-model)
5. [Database and migrations](#database-and-migrations)
6. [Statistics: how things are computed](#statistics-how-things-are-computed)
7. [Falling-asleep estimate](#falling-asleep-estimate)
8. [Reminders](#reminders)
9. [Languages](#languages)
10. [Tips](#tips)
11. [Backup](#backup)
12. [Interface](#interface)
13. [Widgets](#widgets)
14. [How to add…](#how-to-add)
15. [Checks](#checks)
16. [Known limitations](#known-limitations)

---

## Principles

1. **Logic is separate from the screen.** Everything that computes (dates, statistics, formats, backups, tip rotation, reminders) is pure functions in `src/domain` and `src/tips`, without React, Expo or the database. They are easy to test and to move.
2. **One path to the data.** Screens don't know about SQLite. They use the `useApp()` context, which talks to the `SleepRepository` interface. You can change the storage (or add sync) without touching the screens.
3. **Future features plug in through interfaces and switches.** The watch is a `SleepSource`, tips are a `TipsProvider`, and features are turned on in `src/config/features.ts`.
4. **Everything that can be checked without a phone is covered by automated tests**, including SQL: the tests run the same queries against a real SQLite (the `node:sqlite` module built into Node).
5. **Two languages, one source of truth.** All user-facing text lives in the dictionaries `src/i18n/uk.ts` and `src/i18n/en.ts`. The type of the dictionary is taken from the Ukrainian one, so a missing English string is a type error. Nothing depends on `Intl` or on the device locale: month and weekday names and plural forms are written by hand, so Android's `Intl` differences don't matter.

---

## Project structure

Only the parts that matter for development are described. Build output (`node_modules/`, `harness/dist/`, `harness/shots/`, `.expo/`, the generated `android/` and `ios/` folders) is not in the repository.

```
sleep-tracker/
├── App.tsx                    entry: fonts, splash screen, database, providers, startup error screen
├── index.ts                   Expo entry point
├── app.json                   app name and version, icons, plugins, widget definitions
├── eas.json                   EAS build profiles (preview = APK, development = dev client)
├── package.json               scripts: test, typecheck, build:apk, doctor, fix-versions
├── tsconfig.json              TypeScript settings (strict)
├── CHANGELOG.md               version history (English)
├── README.md                  project overview (for users and visitors)
├── LICENSE
├── .gitignore
├── assets/                    app icon, adaptive icon, splash, notification icon; fonts in fonts/ (Inter, SIL OFL)
├── docs/                      developer documentation (index: docs/INDEX.md)
│   ├── INDEX.md               documentation index
│   ├── README_ua.md, README_de.md   project overview in Ukrainian and German
│   ├── screenshots/           screenshots used by the READMEs
│   ├── images/                logo used by the READMEs
│   ├── APK.md, APK_ua.md      building and installing the APK
│   ├── ARCHITECTURE.md, ARCHITECTURE_ua.md   this document
│   └── ROADMAP.md             plans: watch integration, internet tips feed, other ideas
├── feed/
│   ├── tips.json              internet tips feed (Ukrainian, 299 tips), read from main on GitHub
│   └── tips.en.json           internet tips feed (English, same IDs), read from main on GitHub
├── harness/                   browser test bench (not part of the app)
│   ├── build.sh               bundles the bench with esbuild
│   ├── index.html, entry.tsx  the app running in the browser
│   ├── widgets.tsx            preview of the home-screen widgets
│   ├── lib.cjs                Playwright helpers (open page, screenshot)
│   ├── scenarios*.cjs         browser scenarios (8 files)
│   ├── demo-check.cjs, narrow2.cjs   extra checks (demo data, narrow screens)
│   ├── shim/                  imitations of react-native, widgets, notifications, expo-localization, svg
│   └── README.md
├── plugins/
│   └── withLocalizedNames.js  Expo plugin: app and widget names in the launcher, English and Ukrainian
├── tools/
│   └── make_icons.py          generates the app icon, adaptive icon and splash screen
├── tests/                     automated tests (run with tsx --test)
│   ├── *.test.ts              18 test files: domain, database, tips, widgets, i18n
│   └── helpers/nodeSqlite.ts  SQLite for tests (node:sqlite)
└── src/
    ├── config/features.ts     feature switches and tips feed URLs per language
    ├── i18n/                  languages: index.ts (tr, setLanguage, resolveLanguage), uk.ts, en.ts, plural.ts, device.ts
    ├── domain/                pure logic, no React or Expo
    │   ├── types.ts           data types and default settings
    │   ├── dates.ts, format.ts, sleepTimes.ts, timeStats.ts
    │   ├── stats.ts, streaks.ts, latency.ts, heatmap.ts, chartScale.ts, wheel.ts
    │   ├── reminders.ts, settings.ts, backup.ts, demo.ts, random.ts
    ├── data/                  storage
    │   ├── repository.ts      SleepRepository interface
    │   ├── sqliteRepository.ts, memoryRepository.ts   implementations (phone / tests)
    │   ├── migrations.ts      database schema changes (append only)
    │   ├── openDatabase.ts    the only file that imports expo-sqlite
    │   └── sqlExecutor.ts     five-method SQL wrapper
    ├── integrations/          connections to other sources and services
    │   ├── types.ts           SleepSource interface
    │   ├── sync.ts, registry.ts
    │   ├── healthConnect.ts   watch source (placeholder, switched off)
    │   └── notifications.ts   reminders through expo-notifications
    ├── tips/                  tips and facts
    │   ├── localTips.ts, extraTips.ts, moreTips.ts   built-in Ukrainian set
    │   ├── englishTips.ts     English texts for the same IDs
    │   ├── localized.ts       tips and feed per language
    │   ├── remote.ts          internet feed with cache
    │   ├── provider.ts        fallback between sources
    │   ├── rotation.ts        choice of tip every 2 hours
    │   └── types.ts
    ├── state/                 application state
    │   ├── AppContext.tsx     data and actions for the whole app
    │   ├── selectors.ts, chartData.ts   data prepared for screens and charts
    │   ├── useTip.ts, useRemoteTips.ts, useReminders.ts, useWidgets.ts
    │   ├── useToday.ts, useDemoControls.ts
    ├── screens/               screens
    │   ├── Root.tsx           navigation, pager, Back button
    │   ├── TodayScreen.tsx, StatsScreen.tsx, HistoryScreen.tsx, SettingsScreen.tsx
    │   ├── EntrySheet.tsx     record entry sheet
    │   ├── LatencyPanel.tsx, RemindersGroup.tsx
    ├── ui/                    components in the iOS style
    │   ├── TabBar.tsx, Pager.tsx, ModePager.tsx, Sheet.tsx, Toast.tsx
    │   ├── Wheel.tsx, TimePicker.tsx, DurationPicker.tsx, Stepper.tsx
    │   ├── Card.tsx, ListGroup.tsx, Tile.tsx, Metric.tsx, TipCard.tsx, …
    │   ├── motion.ts, useGrow.ts, useTween.ts, tabGeometry.ts, Reveal.tsx, CrossFade.tsx   animation
    │   ├── haptics.ts         vibration feedback
    │   ├── ErrorBoundary.tsx  catches errors while the app runs
    │   └── charts/            BarChart, HBars, YearHeatmap, MonthHeatmap, heatShared
    ├── theme/                 colors (light/dark), typography, layout sizes, ThemeProvider
    └── widgets/               Android home-screen widgets
        ├── model.ts           what the widgets show (WIDGET_NAMES, snapshot)
        ├── data.ts            data for widgets from the database and cache
        ├── views.tsx, render.tsx   how they look
        └── taskHandler.tsx    updates widgets when the app is closed
```

---

## Layers and dependencies

```
 screens/        Today · Stats · History · Settings · entry sheet
    │  use
    ▼
 ui/             cards, lists, charts, time wheels, bottom bar…
 theme/          colors (light/dark), typography, sizes
    │
    ▼
 state/          AppContext (data + actions), selectors (screen-ready data), useTip, useToday, useWidgets
    │
    ├──────────────▶ data/          SleepRepository: SQLite (phone) · memory (tests)
    ├──────────────▶ integrations/  SleepSource: watch (placeholder) · syncSource
    ├──────────────▶ tips/          TipsProvider: built-in · internet · fallback
    ▼
 domain/         types, dates, formats, statistics, streaks, backups, settings — pure logic
    │
    ▼
 i18n/           dictionaries (uk, en), tr(), language resolution, plural forms
```

Dependencies point downwards only. `domain`, `data`, `tips` and `integrations` may import from `i18n` (the dictionaries and `tr()`), but nothing else from the app. `ui` doesn't know about the database.

| Folder | Purpose |
|---|---|
| `App.tsx`, `index.ts` | Entry point: fonts, splash screen, opening the database, providers, startup error screen |
| `src/config/features.ts` | Switches for future features and the tips feed URLs per language |
| `src/i18n/` | `index.ts` (`tr()`, `setLanguage`, `resolveLanguage`), `uk.ts` and `en.ts` (dictionaries), `plural.ts`, `device.ts` (phone language through `expo-localization`) |
| `src/domain/` | `types`, `dates`, `format`, `stats`, `timeStats`, `streaks`, `latency`, `reminders`, `settings`, `backup`, `demo`, `heatmap`, `chartScale`, `wheel`, `sleepTimes`, `random` |
| `src/data/` | `repository` (interface), `sqliteRepository`, `memoryRepository`, `migrations`, `sqlExecutor`, `openDatabase` (the only file that knows `expo-sqlite`) |
| `src/integrations/` | `types` (the `SleepSource` interface), `sync`, `registry`, `healthConnect` (placeholder), `notifications` |
| `src/tips/` | `localTips` (built-in Ukrainian set), `englishTips` (English texts for the same IDs), `localized` (tips and feed per language), `remote` (internet feed with cache), `provider` (fallbacks), `rotation` (change every 2 hours) |
| `src/state/` | `AppContext`, `selectors`, `chartData`, `useTip`, `useToday`, `useReminders`, `useWidgets`, `useRemoteTips`, `useDemoControls` |
| `src/widgets/` | Android widgets (`react-native-android-widget`): `model` (what to show), `views` (look), `render`, `data`, `taskHandler` (updates when the app is closed) |
| `src/theme/` | `colors`, `typography`, `layout`, `ThemeProvider` |
| `src/ui/` | iOS-style components; `ui/charts` — SVG charts, the "Year in dots" heatmap (`YearHeatmap`) and the "Month in dots" heatmap (`MonthHeatmap`); motion: `motion`, `Pager`, `tabGeometry` (lens geometry), `Tap`, `Reveal`, `CrossFade`, `useGrow`, `useTween` |
| `src/screens/` | Screens and the entry sheet |
| `plugins/withLocalizedNames.js` | Expo config plugin: app and widget names in the phone's launcher, in English (`values/`) and Ukrainian (`values-uk/`) |
| `tests/` | Automated tests (`tsx --test`) |
| `feed/tips.json`, `feed/tips.en.json` | Internet tips feeds in Ukrainian and English, with the same IDs (read from `main` on GitHub) |
| `harness/` | Browser test bench: React Native imitated on the DOM, Playwright scenarios; `?lang=en` runs it in English |
| `tools/make_icons.py` | Generator for the app icon, Android adaptive icon and splash screen |

---

## Data model

One **sleep record** (`SleepRecord`):

| Field | Meaning |
|---|---|
| `date` | `YYYY-MM-DD` — the **wake-up day** (a night from Saturday to Sunday is recorded on Sunday). Local date, no time zone |
| `minutes` | duration in minutes, 0…1440 |
| `source` | `manual` (you entered it) or `watch` (the watch) |
| `meta` | extra data (JSON): demo records have `demo: true`; "by time" records have `times: { bed, wake, latency, latencySource }` (minutes from midnight; `latencySource` is `manual` or `auto`) |
| `createdAt`, `updatedAt` | service timestamps |

The pair `(date, source)` is **unique**: one day can have one of your records and one watch record, and they are never mixed. That is why the "My records / Watch" switch works in the statistics.

**Settings** (`language`, `goalMinutes`, `theme`, `weekStartsOn`, `showTips`, `remoteTips`, `entryMode`, `autoLatency`, `reminders`, `heatByMonth`) are stored in the `settings` table as key–value string pairs. `parseSettings` always returns a valid value, even if the database contains garbage. The internet-tips cache is stored there too (key `tips.remote.cache.v1` for the Ukrainian feed; the English key `tips.remote.cache.v1.en` is reserved for a future English feed).

`minutes` is still the only duration the statistics use: for a "by time" record it is computed once at save time (`wake − bed − falling asleep`, across midnight). Old records without times therefore work as before, and no database migration is needed.

---

## Database and migrations

- Database file: `sleep-tracker.db` in the app's internal storage (`expo-sqlite`, WAL mode).
- **Schema version** — in `PRAGMA user_version`. The list of schema changes is `MIGRATIONS` in `src/data/migrations.ts`. On startup the app runs the migrations that haven't been applied yet.
- **Rule: never edit an old migration — only append a new one to the end of the list.** That keeps existing users' data. An example (commented out) is in the file.
- If the database is newer than the app (for example after rolling back to an older APK), the user sees a clear message instead of losing data.
- The `SqlExecutor` interface is a thin wrapper with five methods. It is implemented by `openDatabase.ts` (on top of `expo-sqlite`) and by the test helper `tests/helpers/nodeSqlite.ts` (on top of `node:sqlite`).

---

## Statistics: how things are computed

Everything is in `src/domain/stats.ts`, in the function `computeStats(records, period, { today, goalMinutes })`.

| Metric | How it is computed |
|---|---|
| Period | Week (starts on Monday or Sunday, per setting), calendar month, calendar year; back/forward navigation, the future is locked |
| Average sleep | Average over the **recorded** nights of the period (days without a record are not included), rounded to the minute |
| Typical night | Median |
| Longest / shortest | Maximum and minimum; on a tie the earliest date is taken |
| Goal reached | Share of recorded nights with duration ≥ goal |
| Sleep debt against the goal | Sum of "goal − sleep" over nights that fell short (surplus doesn't compensate) |
| Regularity | Standard deviation of duration (±), needs ≥ 2 records |
| Nights by hours | Groups: <4, 4–5, 5–6, 6–7, 7–8, 8–9, 9–10, 10+ hours (lower bound included) |
| By weekday | Average separately for Mon, Tue, … Sun |
| Comparison | Difference of the average from the previous period of the same length (last week / month / year) |
| Insights | Up to three short facts from the data (`buildInsights` in `state/selectors.ts`); only with enough records; no medical assessments |
| Logging streak | How many days in a row up to today (or yesterday) have your **manual** records (`domain/streaks.ts`) |
| "Last 7 days" on the home screen | A **rolling window** of the last 7 days, not the calendar week — so it can differ from *Statistics → Week* |

Days that haven't happened yet are not counted as "missed" and don't enter any calculation.

---

## Falling-asleep estimate

`src/domain/latency.ts`. It learns **only** from manual (non-demo) records with `latencySource: 'manual'` — the app's own estimates never feed back into learning. Recent nights weigh more (the weight halves every 14 days), unusually long times to fall asleep are capped, weekdays and weekends are counted separately and blended with the overall value. While there is little data, the estimate leans toward 15 minutes; it counts as "learned" after 7 observations. The error the user sees is computed honestly: each night is predicted only from the earlier nights. This is simple statistics, not a neural network.

---

## Reminders

`src/domain/reminders.ts` is a pure planner, `src/integrations/notifications.ts` wraps `expo-notifications`, and `src/state/useReminders.ts` decides when to recompute.

- For the wake-up day: a morning reminder (usual wake-up time + 15 min, within 6:30–11:00; without data — 8:15), a repeat 4 hours later, and an evening one at 20:30. The next morning adds a "missed night" reminder.
- Planned 7 days ahead. The plan is replaced completely on app start, on return to the app, on save, on delete and on settings change — so a recorded night cancels its own reminders. **If the app isn't opened for more than a week, reminders stop.**
- The exact-alarm permission is not requested, so Android may show a notification with a small delay.
- Texts come from `tr().notifications`, so they follow the app language. The channel name is translated too.

---

## Languages

The app has two interface languages: Ukrainian and English.

- **Setting:** `settings.language` is `system` (default), `uk` or `en`. In *Settings → Language* the user chooses "Same as phone", "Українська" or "English".
- **Resolution:** `resolveLanguage(preference, deviceCode)` in `src/i18n/index.ts`. `system` gives Ukrainian only when the phone's language is `uk`, English otherwise. The phone language comes from `expo-localization` (`src/i18n/device.ts`).
- **Current language:** one module-level value. `AppContext` sets it during render from the setting and the phone language, and `taskHandler` sets it before drawing widgets. Pure formatting functions call `tr()`, which returns the dictionary of the current language. Components that build text in `useMemo` must list `language` among their dependencies, otherwise they keep the old language until they remount.
- **Dictionaries:** `uk.ts` is the master; `en.ts` is typed as `Strings` from it. Plural forms: `plural(n, one, few, many)` for Ukrainian and `pluralEn(n, one, many)` for English.
- **Widget picker and launcher names:** these come from Android resources (`values/` English, `values-uk/` Ukrainian), written by `plugins/withLocalizedNames.js`. They follow the **phone** language, not the in-app setting. Widget contents follow the app setting.
- **Tests:** `tests/i18n.test.ts` checks language resolution, that every built-in tip has an English text with the same ID (and that it contains no Cyrillic), and that a formatted duration in English contains no Cyrillic.
- **Harness:** `?lang=en` in the URL runs the browser bench in English (`harness/shim/localization.ts` imitates `expo-localization`).

---

## Tips

- `src/tips/rotation.ts` divides the time into two-hour slots by **local time**; the slot number picks the tip. The choice is **deterministic** (`seededShuffle`): after an app restart the tip is the same, within one cycle each tip is shown exactly once, and the same tip doesn't repeat twice in a row at the cycle boundary.
- `useCurrentTip` (`src/state/useTip.ts`) loads the list, sets a timer for the start of the next slot, and recomputes the tip when the app returns to the screen. The pool is keyed by language: switching the language doesn't mix texts.
- **Built-in tips** (391): `localTips.ts`, `extraTips.ts`, `moreTips.ts` (Ukrainian). `englishTips.ts` maps the same IDs to English texts. `localized.ts` returns the set for the current language.
- **Internet feeds:** `feed/tips.json` (Ukrainian) and `feed/tips.en.json` (English), 299 tips each, with the same IDs. The app reads the feed for its language from `main` on GitHub once a day and caches it in the database under a separate key per language (`tips.remote.cache.v1` for Ukrainian, `tips.remote.cache.v1.en` for English). `TIPS_FEED_URLS` in `src/config/features.ts` holds the address per language. Until the branch is merged into `main`, the feed address returns an error: the app then shows the built-in tips and the cache, nothing breaks.
- Sources (`TipsProvider`) are tried in order through `FallbackTipsProvider`: internet feed (if enabled) → built-in set.
- The feed format and the validation rules are in [ROADMAP.md](ROADMAP.md#2-поради-й-факти-з-інтернету).

---

## Backup

Plain text in JSON format; any editor can open it:

```json
{"app":"sleep-tracker","version":1,"exportedAt":"2026-10-06T12:00:00.000Z","settings":{"language":"system","goalMinutes":480,"theme":"system","weekStartsOn":1,"showTips":true},
"records":[
{"date":"2026-10-05","minutes":465,"source":"manual"}
]}
```

- Demo records are **not** included.
- During restore (`parseBackup`) the text is found even inside quotes or a code block; invalid records are skipped (and counted), and if no valid record remains a clear error is shown.
- Restore **adds and updates** (`upsertMany`): records for the same dates are replaced with the values from the backup, the rest stays.
- A backup made with a newer format version (`version` greater than the one the app knows) makes the app ask for an update.
- Error messages and the backup texts come from the dictionary.

---

## Interface

- **Style:** grouped cards with rounded corners, large titles, a floating bottom bar with a central "+" button and a glass-style lens, a segmented control, iOS-style switches, a bottom sheet with hour and minute wheels, the moon phase shown as a goal ring, the "Year in dots" heatmap, light haptic feedback (`expo-haptics`).
- **Motion:** only `Animated` with the native driver for transforms and opacity. The single source of truth for paging is `scrollX` of the pager; the lens, pages and indicators take their position from it, so swipe, tap and drag stay in sync. Springs are in `ui/motion.ts`; the system "Reduce motion" setting turns animations off.
- **Font:** Inter (Regular, Medium, SemiBold, Bold) — the closest free font to San Francisco; SIL OFL license, text in `assets/fonts/LICENSE-Inter.txt`. We don't set `fontWeight` ourselves: each weight is a separate file.
- **Themes:** light and dark palettes in `theme/colors.ts`; the "Theme" setting is system / light / dark.
- **Accessibility:** accessibility labels for screen readers come from the dictionary; minimum touch target 44 dp (`layout.hit`). Behavior with a very large system font has not been checked separately.
- **Android specifics:** the Back button closes the sheet first, then goes to "Today", and only then exits the app (`screens/Root.tsx`); the `Modal` has its own `SafeAreaProvider`; the tab bar adapts to narrow screens (< 380 dp); the status bar icon color follows the theme.
- **Startup error screen:** if the database can't be opened, instead of a white screen the app shows an explanation and a "Try again" button (`App.tsx`). Runtime errors are caught by `ErrorBoundary`.

---

## Widgets

Three widgets are described in `app.json` (the `react-native-android-widget` plugin: sizes, fonts), and their names must match `WIDGET_NAMES` in `src/widgets/model.ts`. Their labels and descriptions are localized by `plugins/withLocalizedNames.js` (the plugin must be listed **before** `react-native-android-widget` in `app.json`). Widget data comes from two paths: while the app is open, `useWidgets` updates it after every change; when the app is closed, Android runs `taskHandler` every 30 minutes (the tip widget — every 2 hours), and it reads the database. The "Log sleep" button opens `sleeptracker://add`. Changing widgets needs a new APK build. Browser preview: `bash harness/build.sh`, then `harness/dist/widgets.html` (add `?lang=en` for English) — it's an approximation, not how it looks on the phone.

---

## How to add…

**A new statistic.** Add a field to `PeriodStats` and compute it in `computeStats` (`domain/stats.ts`), write a test in `tests/stats.test.ts`, show it as a `Tile`/`Metric` in `StatsScreen.tsx`.

**A new setting.** Add the field to `Settings` and `DEFAULT_SETTINGS` (`domain/types.ts`), handle it in `parseSettings` / `serializeSettings` (`domain/settings.ts`) and in the backup whitelist (`domain/backup.ts`), then add a row in `SettingsScreen.tsx`.

**A new text.** Add the key to `src/i18n/uk.ts` and to `src/i18n/en.ts` (the English file won't compile without it). Use `tr()` at render time, not at module load. If the text is built inside `useMemo`, add `language` to the dependencies.

**A schema change.** Append a new migration **to the end** of `MIGRATIONS` (`data/migrations.ts`), update both repository implementations (SQLite and memory), and add a test in `tests/repository.test.ts`.

**A new data source** (for example another sleep service): implement `SleepSource` (`integrations/types.ts`), register it in `registry.ts` behind a switch in `config/features.ts`, and extend `SourceId` in `domain/types.ts` and its label in the dictionaries (`sources`). The rest (saving to the database, statistics, the switch) is already done.

**New tips.** Add them to `tips/localTips.ts` (a unique `id`), **and** add the English text with the same `id` to `tips/englishTips.ts` (the test checks that both sets have the same IDs). Or add them to the internet feed.

**A new tab.** Add a screen in `screens/`, a key in `TabKey` and a label with an icon in `ui/TabBar.tsx` (labels come from `tr().tabs`), connect it in `screens/Root.tsx`. New icons are drawn as outlines in `ui/Icon.tsx`.

---

## Checks

| Command | What it checks |
|---|---|
| `npm test` | 170 automated tests: sleep times, falling-asleep estimate, reminders, dates, formats and plural forms, languages and English tips, statistics, streaks, chart calculations, the year heatmap, widget data, tab geometry, wheels wrapping around, backups, the repository on real SQLite (migrations, atomic batch writes, replacing source data), source sync, tip rotation and feed loading |
| `npm run typecheck` | Strict TypeScript (`strict`); the English dictionary must match the Ukrainian one |
| `bash harness/build.sh` + `node harness/scenarios*.cjs` | Browser scenarios: tabs, sheet, "Year in dots", tips, demo data, times and falling asleep, reminders, taps (close button, weekdays), wheels wrapping, internet tips, dot grids by month and year. About 77 checks in 8 files. Add `?lang=en` to run them in English. Needs Playwright and esbuild |
| `npx expo-doctor` | Compatibility of package versions and Expo settings |

The interface was also checked in the browser bench, which replaces React Native with web elements and imitates Android (theme, window size, Back button, dialogs, clipboard). This is an approximation of the phone (shadows, fonts and gestures differ), not a replacement for testing on a real device.

---

## Known limitations

- **The date is local.** The app doesn't store the time zone: after a flight, "today" is determined by the phone's time zone.
- **One record per day per source.** Several sleeps in one day (night + nap) are not stored separately — enter the total.
- **Maximum 24 hours** per record; the sleep goal is from 4 to 12 hours in 15-minute steps.
- **Android's automatic backup.** It has not been verified whether Android saves and restores the app's data from its own APK, so don't rely on it — use your own text backup.
- **The English feed goes live after the merge.** Until `feed/tips.en.json` is in `main`, the English app shows built-in tips and the last cache, and "Refresh now" reports an error.
- **Widget picker names follow the phone language**, not the in-app setting (by Android's design).
- **Not checked on a real device for 1.4.0.** See the "Checks" section above and [APK.md](APK.md).
