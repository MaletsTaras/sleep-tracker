<div align="center">

<img src="images/logo.png" width="128" alt="Sleep Tracker logo">

# Sleep Tracker

Ein ruhiges Offline-Schlaftagebuch für Android

**Version 1.4.0**

[![Release](https://img.shields.io/badge/release-v1.4.0-0984E3)](https://github.com/MaletsTaras/sleep-tracker/releases/tag/v1.4.0)
[![Downloads](https://img.shields.io/github/downloads/MaletsTaras/sleep-tracker/total)](https://github.com/MaletsTaras/sleep-tracker/releases)
![Android](https://img.shields.io/badge/Android-7.0%2B-3DDC84?logo=android&logoColor=white)
[![License](https://img.shields.io/github/license/MaletsTaras/sleep-tracker)](../LICENSE)

[![APK](https://img.shields.io/badge/APK%20herunterladen-APK-6C5CE7?style=for-the-badge&logo=android&logoColor=white)](https://github.com/MaletsTaras/sleep-tracker/releases/latest/download/sleep-tracker.apk)

---

[English](../README.md) | [Українська](README_ua.md) | **Deutsch**

</div>

---

Sleep Tracker ist ein ruhiges, privates Schlaftagebuch. Jeden Morgen trägst du ein, wie lange du geschlafen hast, und die App macht daraus übersichtliche Statistiken für Woche, Monat und Jahr. Sie funktioniert vollständig offline, ohne Konto, ohne Werbung und ohne Analyse. Deine Einträge bleiben auf deinem Handy.

## Neu in 1.4.0

- **Englische Oberfläche.** Wähle Englisch, Ukrainisch oder die Sprache des Handys unter *Settings → Language*.
- **Alles übersetzt:** Datum, Zahlen, Benachrichtigungen, Fehlermeldungen, Demodaten und Widgets.
- **Namen von App und Widgets** folgen in der Widget-Auswahl der Sprache des Handys.
- **391 Tipps und Fakten auf Englisch**, dazu ein englischer Online-Feed.

## Funktionen

- **Schnell eintragen**: Trage die letzte Nacht nach Dauer oder nach Schlafenszeit und Aufwachzeit ein. Du kannst heute oder jeden vergangenen Tag erfassen.
- **Einschlafen**: Gib an, wie lange du zum Einschlafen gebraucht hast, oder lass die App einen typischen Wert aus deinen Einträgen lernen.
- **Statistik**: Durchschnittliche und typische Nacht, dein Schlafziel, Schlafdefizit, Regelmäßigkeit, Nächte nach Stundenbereichen, Muster nach Wochentagen und Vergleich mit dem vorherigen Zeitraum.
- **Jahr in Punkten**: Ein ganzes Jahr in einem Raster, ein Quadrat pro Nacht, damit Muster sofort sichtbar werden.
- **Erinnerungen**: Ein sanfter Hinweis, wenn eine Nacht noch nicht eingetragen ist.
- **Widgets**: "Letzte Nacht", "Sieben Nächte" und "Tipp des Tages" auf dem Startbildschirm, in hellem und dunklem Design.
- **Tipps und Fakten**: 391 integrierte Tipps und Fakten sowie ein optionaler Online-Feed, der einmal täglich aktualisiert wird.
- **Deine Daten**: Sicherung und Wiederherstellung als Text sowie ein Demo-Modus, um die App vor den eigenen Einträgen auszuprobieren.

[Alle Releases und Änderungen](../CHANGELOG.md)

## Screenshots

> Die Screenshots zeigen die englische Oberfläche.

### Schlaf eintragen

Gib Schlafenszeit und Aufwachzeit an oder trage die Dauer direkt ein. Der Verlauf ist immer mit einem Tipp erreichbar.

<p align="center">
  <img src="screenshots/sleeprecord_time_dark.jpg" width="32%" alt="sleeprecord_time_dark">
  <img src="screenshots/sleeprecord_hours_dark.jpg" width="32%" alt="sleeprecord_hours_dark">
  <img src="screenshots/history_dark.jpg" width="32%" alt="history_dark">
</p>

### Statistik

Woche, Monat und Jahr auf einen Blick: Durchschnittswerte, Fortschritt zum Ziel, Regelmäßigkeit und ein ganzes Jahr in Punkten.

<p align="center">
  <img src="screenshots/statistics_week_dark.jpg" width="24%" alt="statistics_week_dark">
  <img src="screenshots/statistics_year_dark.jpg" width="24%" alt="statistics_year_dark">
  <img src="screenshots/statistics_yeardots_dark.jpg" width="24%" alt="statistics_yeardots_dark">
  <img src="screenshots/statistics_sleeproutine_dark.jpg" width="24%" alt="statistics_sleeproutine_dark">
</p>

### Helles und dunkles Design

Die App folgt dem Systemdesign, oder du wählst es in den Einstellungen.

<p align="center">
  <img src="screenshots/main_light.jpg" width="24%" alt="main_light">
  <img src="screenshots/main_dark.jpg" width="24%" alt="main_dark">
  <img src="screenshots/sleeprecord_time_light.jpg" width="24%" alt="sleeprecord_time_light">
  <img src="screenshots/sleeprecord_time_dark.jpg" width="24%" alt="sleeprecord_time_dark">
</p>

### Sprachen

Die App gibt es auf **Englisch** und **Ukrainisch**. Deutsch ist geplant, aber noch nicht in der App.

<p align="center">
  <img src="screenshots/settings1_dark.jpg" width="32%" alt="settings1_dark">
</p>

## Installation

1. Lade **sleep-tracker.apk** aus dem [neuesten Release](https://github.com/MaletsTaras/sleep-tracker/releases/latest/download/sleep-tracker.apk) herunter.
2. Öffne die Datei auf dem Handy und erlaube **Installation unbekannter Apps** für Browser oder Dateimanager.
3. Falls Play Protect vor einem unbekannten Entwickler warnt: **Weitere Details → Trotzdem installieren**.

Zum Aktualisieren installierst du die neue APK über die alte. Deine Einträge bleiben erhalten. Benötigt Android 7.0 oder neuer.

## Datenschutz

Kein Konto, keine Werbung, keine Analyse. Die App lädt deine Einträge nie hoch. Sie lädt nur eine öffentliche Datei mit Tipps herunter, das lässt sich in den Einstellungen abschalten.

## Pläne

- Deutsche Sprache
- Schlafdaten von einer Smartwatch über Health Connect

## Für Entwickler

Gebaut mit Expo und React Native (TypeScript). Die Entwicklerdokumentation ist auf Englisch.

[APK bauen](APK.md) · [Architektur](ARCHITECTURE.md) · [Änderungen (englisch)](../CHANGELOG.md) · [Alle Dokumente](INDEX.md)

## Wie es entstanden ist

Sleep Tracker wurde mithilfe künstlicher Intelligenz geschrieben (Claude von Anthropic). Der Autor legt die Anforderungen fest, testet die App auf einem echten Handy und trifft die Produktentscheidungen.

## Lizenz

[MIT](../LICENSE). Die Schrift Inter steht unter der [SIL Open Font License](../assets/fonts/LICENSE-Inter.txt).
