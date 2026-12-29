# Changelog

All notable changes to Sleep Tracker. Newest first. Dates are the dates of the release commits.

## [1.4.0] — unreleased

Branch: `feature/v1.4.0-language`.

### Added
- English interface. New **Language** setting in *Settings → Language*: "Same as phone" (default), "Українська", "English". "Same as phone" uses Ukrainian on Ukrainian-language phones and English otherwise.
- Dates, numbers, plurals, notifications, error messages, demo data and widget content are translated.
- App name and widget names in the phone's widget picker follow the phone's language.
- Built-in tips and facts (391) are available in English, with the same set of IDs as in Ukrainian.

### Changed
- The "Watch" source label is taken from the translation dictionary.
- Internet tips: a separate cache for each language, and an English tips feed (`feed/tips.en.json`, 299 tips with the same IDs as the Ukrainian feed). The English feed goes live after the branch is merged into `main`.

### Fixed
- History rows: the bedtime/wake-up line wraps instead of being cut off on narrow screens.

## [1.3.2] — 2026-12-25

### Fixed
- Hour and minute wheels stick exactly to the selected number after release and no longer jump. Android rounded the snap interval to whole pixels, and the error accumulated row by row; each row now has its own snap offset.

## [1.3.1] — 2026-12-24

Version 1.3.0 was renamed to 1.3.1 before release; there is no separate 1.3.0 release.

### Added
- Three home-screen widgets: "Last night" (2×2, with a "Log sleep" button), "Seven nights" and "Tip of the day" (4×2), in light and dark themes.
- Year view: "Year in dots" is a continuous grid from top to bottom, one row per week, with a "Continuous / By month" switch. The same dot grid with numbers is available in the month statistics.
- Tips: the built-in set grew from 172 to 391; the internet feed grew from 40 to 299. Settings shows when internet tips were last loaded and has a "Refresh now" button.

### Fixed
- The close (×) button in the entry form closes it on the first tap.
- "By weekday" columns (month and year) can be tapped to show the average and the number of nights.
- Hour and minute wheels wrap around: after 23 comes 0, after 59 comes 00 (both "By time" and "By duration").
- After testing on a phone: the close button responds on the first touch; switching between "By time" and "By duration" is smooth and no longer changes the sheet height; the wheels no longer stay between two numbers; "By weekday" shows the average before a day is selected.

## [1.2.0] — 2026-12-23

### Added
- "By time" entry: bedtime, wake-up time and time to fall asleep.
- "Auto" mode: the app learns from your records and estimates falling asleep itself.
- "Sleep schedule" block in the statistics; times in the history.
- Reminders about a missing entry: in the morning, four hours later, in the evening, and the next morning about a missed night.
- Log the day before with one tap.

### Changed
- Application identifier: `com.slexxpy.sleeptracker.app`.

## [1.1] — 2026-11-23

### Added
- Glass-style animations, a lens-shaped indicator on the tabs, swipe between screens.
- "Year in dots" in the statistics.
- Internet tips and facts, and demo data. The built-in set grew from 39 to 172.

## [1.0.0] — 2026-10-24

First release: sleep entry, the "Today" screen, statistics for week, month and year, history, settings, backup, demo data and tips.
