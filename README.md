<div align="center">

<img src="docs/images/logo.png" width="128" alt="Sleep Tracker logo">

# Sleep Tracker

A calm, offline sleep diary for Android

**Version 1.4.0**

[![Release](https://img.shields.io/badge/release-v1.4.0-0984E3)](https://github.com/MaletsTaras/sleep-tracker/releases/tag/v1.4.0)
[![Downloads](https://img.shields.io/github/downloads/MaletsTaras/sleep-tracker/total)](https://github.com/MaletsTaras/sleep-tracker/releases)
![Android](https://img.shields.io/badge/Android-7.0%2B-3DDC84?logo=android&logoColor=white)
[![License](https://img.shields.io/github/license/MaletsTaras/sleep-tracker)](LICENSE)

[![APK](https://img.shields.io/badge/Download-APK-6C5CE7?style=for-the-badge&logo=android&logoColor=white)](https://github.com/MaletsTaras/sleep-tracker/releases/latest/download/sleep-tracker.apk)

---

**English** | [Українська](docs/README_ua.md) | [Deutsch](docs/README_de.md)

</div>

---

Sleep Tracker is a quiet, private sleep diary. Each morning you log how long you slept, and the app turns those entries into clear statistics for the week, the month and the year. It works fully offline, with no account, no ads and no analytics. Your records stay on your phone.

## What is new in 1.4.0

- **English interface.** Choose English, Ukrainian, or follow the phone language in *Settings → Language*.
- **Translated everything:** dates, numbers, notifications, error messages, demo data and widgets.
- **Widget and app names** follow the phone language in the widget picker.
- **391 tips and facts in English**, with an English online feed.

## Features

- **Quick logging**: Enter last night by duration, or by bedtime and wake-up time. You can log today or any past day.
- **Falling asleep**: Enter how long it took to fall asleep, or let the app learn a typical value from your records.
- **Statistics**: Average and typical night, your sleep goal, sleep debt, regularity, nights by hour range, weekday patterns and comparison with the previous period.
- **Year in dots**: A whole year on one grid, one square per night, so patterns show at a glance.
- **Reminders**: A gentle nudge when a night has not been logged yet.
- **Widgets**: "Last night", "Seven nights" and "Tip of the day" on your home screen, in light and dark themes.
- **Tips and facts**: 391 built-in tips and facts, plus an optional online feed that refreshes once a day.
- **Your data**: Text backup and restore, and a demo mode to try the app before logging your own nights.

[View all releases and changes](CHANGELOG.md)

## Screenshots

> Screenshots show the English interface.

### Log your sleep

Pick the time you went to bed and woke up, or enter the duration directly. Your history is always one tap away.

<p align="center">
  <img src="docs/screenshots/sleeprecord_time_dark.jpg" width="32%" alt="sleeprecord_time_dark">
  <img src="docs/screenshots/sleeprecord_hours_dark.jpg" width="32%" alt="sleeprecord_hours_dark">
  <img src="docs/screenshots/history_dark.jpg" width="32%" alt="history_dark">
</p>

### Statistics

See your week, month and year at a glance: averages, goal progress, regularity and a full year in dots.

<p align="center">
  <img src="docs/screenshots/statistics_week_dark.jpg" width="24%" alt="statistics_week_dark">
  <img src="docs/screenshots/statistics_year_dark.jpg" width="24%" alt="statistics_year_dark">
  <img src="docs/screenshots/statistics_yeardots_dark.jpg" width="24%" alt="statistics_yeardots_dark">
  <img src="docs/screenshots/statistics_sleeproutine_dark.jpg" width="24%" alt="statistics_sleeproutine_dark">
</p>

### Light and dark themes

The whole app follows your system theme, or you can choose one in Settings.

<p align="center">
  <img src="docs/screenshots/main_light.jpg" width="24%" alt="main_light">
  <img src="docs/screenshots/main_dark.jpg" width="24%" alt="main_dark">
  <img src="docs/screenshots/sleeprecord_time_light.jpg" width="24%" alt="sleeprecord_time_light">
  <img src="docs/screenshots/sleeprecord_time_dark.jpg" width="24%" alt="sleeprecord_time_dark">
</p>

### Languages

The app speaks **English** and **Ukrainian**. German is planned.

<p align="center">
  <img src="docs/screenshots/settings1_dark.jpg" width="32%" alt="settings1_dark">
</p>

## Install

1. Download **sleep-tracker.apk** from the [latest release](https://github.com/MaletsTaras/sleep-tracker/releases/latest/download/sleep-tracker.apk).
2. Open the file on your phone and allow **Install unknown apps** for your browser or file manager.
3. If Play Protect warns about an unknown developer: **More details → Install anyway**.

To update, install the new APK over the old one. Your records are kept. Requires Android 7.0 or newer.

## Privacy

No account, no ads, no analytics. The app never uploads your records. It only downloads a public file with tips, and you can turn that off in Settings.

## Roadmap

- German language
- Sleep data from a smartwatch through Health Connect

## For developers

Built with Expo and React Native (TypeScript). Developer documentation is in English.

[Build the APK](docs/APK.md) · [Architecture](docs/ARCHITECTURE.md) · [Changelog](CHANGELOG.md) · [All docs](docs/INDEX.md)

## How it was made

Sleep Tracker was written with the help of artificial intelligence (Claude by Anthropic). The author sets the requirements, tests the app on a real phone and makes the product decisions.

## License

[MIT](LICENSE). The Inter font is licensed under the [SIL Open Font License](assets/fonts/LICENSE-Inter.txt).
