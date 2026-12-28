# How to get the APK and install the app on your phone

> Ukrainian version: [APK_ua.md](APK_ua.md)

This guide takes you from the project folder to a working **Sleep Tracker** on your Android phone. No Android or programming knowledge is needed: it's a few terminal commands and a few clicks on expo.dev.

**How it works.** A phone can't turn source code into an app by itself. A free cloud service, Expo's EAS Build, does that: you send it the project, after 10–60 minutes you get a ready `.apk` file, and you install it like any other app. You don't need Android Studio on your computer.

> **Honest caveat.** The code is covered by automated tests (170 tests of logic and the database) and by a browser harness that imitates the phone screen. Version 1.3.2 was built with EAS and tested on a real phone. Version 1.4.0 (English interface) has **not yet been checked on a real phone**, so small issues are possible. If the build stops with an error, copy the end of its log and [open an issue](https://github.com/MaletsTaras/sleep-tracker/issues) (see "If something goes wrong" below).

**Where to get the project.** Clone the repository from GitHub (`git clone https://github.com/MaletsTaras/sleep-tracker.git`) or download it as a ZIP from the repository page. Until v1.4.0 is merged into `main`, build from the branch `feature/v1.4.0-language` (`git checkout feature/v1.4.0-language`).

**Shortcut: a ready APK.** If the repository page has a release with an APK attached (**Releases** on the right side of the page), you can download the APK from there and go straight to [step 9](#9-install-on-the-phone). You can skip steps 1–8 in that case.

---

## Contents

0. [What you need](#0-what-you-need)
1. [Get the project and open a terminal](#1-get-the-project-and-open-a-terminal)
2. [Install the dependencies](#2-install-the-dependencies)
3. [Align package versions with Expo](#3-align-package-versions-with-expo)
4. [Optional: run the automated tests](#4-optional-run-the-automated-tests)
5. [Check the app identifier](#5-check-the-app-identifier)
6. [Install EAS CLI and sign in](#6-install-eas-cli-and-sign-in)
7. [Start the APK build](#7-start-the-apk-build)
8. [Wait for the build and download the APK](#8-wait-for-the-build-and-download-the-apk)
9. [Install on the phone](#9-install-on-the-phone)
10. [First launch](#10-first-launch)
11. [Updating the app](#updating-the-app)
12. [Backing up your data](#backing-up-your-data)
13. [Free plan limits](#free-plan-limits)
14. [Google's new rule for "sideloaded" APKs](#googles-new-rule-for-sideloaded-apks)
15. [Fast development with live reload](#fast-development-with-live-reload)
16. [If something goes wrong](#if-something-goes-wrong)

---

## 0. What you need

| What | Details |
|---|---|
| Computer | Windows 10/11, macOS or Linux with internet access |
| Node.js | version **22.13 or newer** (the current LTS is fine) — download from [nodejs.org](https://nodejs.org). Check with `node -v` |
| Expo account | free, sign up at [expo.dev/signup](https://expo.dev/signup) (you need an e-mail address; confirm it from the e-mail) |
| Phone | Android 7.0 or newer |
| Time | the first build takes from 20 minutes to an hour (most of it is the queue on the free plan) |

Nothing has to be paid. A Google Play developer account ($25) is needed only to publish in the store — it is not needed to install the app on your own phone.

---

## 1. Get the project and open a terminal

1. Clone the repository or unpack the ZIP into any folder, for example `Documents\sleep-tracker`.
2. Open a terminal **inside this folder**:
   - **Windows 11:** in File Explorer open the `sleep-tracker` folder, right-click an empty spot and choose "Open in Terminal".
   - **Windows 10:** in File Explorer open the folder, type `cmd` in the address bar and press Enter.
   - **macOS:** Terminal → type `cd ` and drag the folder into the window → Enter.
3. Check that Node.js is installed:

   ```bash
   node -v
   ```

   It should print `v22.13.0` or higher. If the version is lower, install a newer one from [nodejs.org](https://nodejs.org) and reopen the terminal.

> **Windows PowerShell:** if you see "running scripts is disabled on this system", run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once and confirm. Or use the plain command prompt (`cmd`), which doesn't have this problem.

---

## 2. Install the dependencies

```bash
npm install
```

This downloads all the libraries into the `node_modules` folder (2–5 minutes). Yellow warnings (`npm warn`) are normal. Red errors (`npm error`) — see [«If something goes wrong»](#if-something-goes-wrong).

---

## 3. Align package versions with Expo

```bash
npx expo install --fix
npx expo-doctor
```

- **The first command** picks the exact versions of all packages that are compatible with your Expo SDK 57 and updates them in `package.json`. The versions in the project were written from the documentation, but were not checked by a real install here — so this step guards against the most common cause of failed builds.
- **The second command** checks the project for typical problems. If it reports errors (✖), fix them following the hints in the text, or [open an issue](https://github.com/MaletsTaras/sleep-tracker/issues). Warnings about network access or language settings can be ignored.

---

## 4. Optional: run the automated tests

```bash
npm test
```

Expected summary: `pass 170`, `fail 0`. The tests check statistics, dates, backups, the SQLite database, tip rotation, translations and so on. They are not needed for the build, but they confirm that the logic works on your Node version.

`npm run typecheck` checks the types. If it reports type errors, that **does not** stop the APK build (types aren't checked during the build), but report it in an [issue](https://github.com/MaletsTaras/sleep-tracker/issues) and it will be fixed.

---

## 5. Check the app identifier

Every Android app has a unique identifier (the package name). In `app.json` the current one is:

```json
"android": {
  "package": "com.slexxpy.sleeptracker.app",
```

Keep it as it is. You can change it to your own (for example `com.ivan.sleeptracker`: lowercase Latin letters, digits and dots, at least two parts, each starting with a letter), but only **before the first build**.

> **Do this before the first build.** The signing key is tied to the identifier. If you change it later, Android treats the new file as a different app: it installs next to the old one and the data is not transferred.

---

## 6. Install EAS CLI and sign in

```bash
npm install --global eas-cli
eas login
```

`eas login` asks for your e-mail (or username) and your Expo password. To check that you're signed in: `eas whoami`.

If you don't want to install the program globally, write `npx eas-cli@latest …` instead of `eas …` (for example `npx eas-cli@latest login`).

---

## 7. Start the APK build

set EAS_NO_VCS=1 - то крч треба кодний раз вводити бро

```bash
eas build --platform android --profile preview
```

Shortcut: `npm run build:apk`.

The `preview` profile is already set up in `eas.json` so that the output is an **`.apk`** (a normal file you can install directly), not an `.aab` (the format for Google Play, which can't be installed directly).

On the first run the terminal asks a few questions:

| Question | Answer |
|---|---|
| `Would you like to automatically create an EAS project for @your-name/sleep-tracker?` | **Y** — creates the project in your account and adds `extra.eas.projectId` to `app.json`. Keep it |
| `Generate a new Android Keystore?` | **Y** — creates the signing key and stores it in your Expo account |
| An offer to initialize git or commit the changes | you can accept (**Y**) or decline — git is not required |

> **The signing key (keystore) is the "passport" of your app.** Every update must be signed with the same key, otherwise Android won't install it over the old version. EAS keeps the key in your account; don't delete the project on expo.dev. You can download a backup of the key with `eas credentials`.

After you send the build, a link to the build page appears. You can close the terminal — the build keeps running in the cloud.

---

## 8. Wait for the build and download the APK

1. Open the link from the build, or go to [expo.dev](https://expo.dev) → your account → **Projects** → **sleep-tracker** → **Builds**.
2. The status goes *In queue* → *In progress* → *Finished*. On the free plan the queue has a low priority: from a few minutes to an hour or more. The build itself takes 10–20 minutes.
3. When the status is *Finished*, the build page shows a download button (**Install** / **Download**) and a QR code.

---

## 9. Install on the phone

The easiest way is to do everything on the phone itself:

1. Open the build page on the phone (send yourself the link in Telegram, Viber or by e-mail) **or** point the phone's camera at the QR code on the computer screen.
2. Tap **Install / Download** and download the `.apk` file.
   - Chrome may warn that this type of file can harm your device — choose "Download anyway". This is the standard warning for any APK.
3. Open the downloaded file (from the download notification or the Files app).
4. Android will ask to allow installation from this source (**"Install unknown apps"**). Switch it on for the browser or file manager you opened the file from, then go back.
5. Tap **Install**.
   - Google Play Protect may warn about an unknown developer or offer to scan the app. Tap **"More details"** → **"Install anyway"** (button names differ slightly between Android versions). This is expected: the app is not from Google Play, it's your own.
6. Tap **Open**.

Other ways: download the `.apk` to the computer and copy it to the phone with a cable or through Google Drive; or install from the computer with `adb install file-name.apk` (needs a USB cable, USB debugging and the `adb` tool).

After installing, you can switch "Install unknown apps" off again for that browser.

---

## 10. First launch

- The app is called **Sleep Tracker** (in the Ukrainian interface «Трекер сну»); the icon is a moon on a purple background.
- Language: by default the app follows the phone's language — Ukrainian on a Ukrainian phone, English otherwise. You can change it in *Settings → Language*.
- On the home screen, tap **"Log sleep"** (or the "+" button at the bottom), choose hours and minutes with the wheels or quick buttons, then tap **"Save"**.
- Want to see the statistics without entering anything? Tap **"See an example"** — 400 days of demo data appear (about 150 of them also come as "watch" records, so the watch switch in the statistics becomes visible). They are marked as demo, and you can remove them with one button: *Settings → Data → "Remove demo data"*. Your own records are not touched.
- Widgets for the home screen: long-press an empty spot → "Widgets" → "Sleep Tracker". There are three: "Last night" (with a "Log sleep" button), "Seven nights" and "Tip of the day".
- All data is stored **only on the phone** and is not sent anywhere.
- The app asks for permission to send notifications. To check them: *Settings → Reminders → "Send a test notification"* — it arrives within a few seconds.

---

## Updating the app

After code changes (or after switching on new features, see [ROADMAP.md](ROADMAP.md)):

1. Run `eas build --platform android --profile preview` again (don't create a new package — just run the command).
2. Download the new `.apk` and open it on the phone — it installs **over** the old one and **the data is kept**. You don't need to delete the old app.

The `preview` profile has `autoIncrement: true`: the build number (versionCode) grows automatically, so Android always treats the new file as an update.

If Android says "App not installed" — this usually means the signing key or the package identifier differs from the installed version. In that case: make a [backup](#backing-up-your-data), delete the old app and install the new one. The data can then be restored from the backup.

---

## Backing up your data

The data lives in the app's storage. **Deleting the app (or "Clear data") erases it.** Don't rely on Android's automatic backup — make your own:

1. *Settings → Data → "Send backup"*: choose where to send it (notes, Telegram "Saved messages", e-mail). The copy is plain text.
2. Or *"Copy backup"* and paste the text into your notes.
3. On the new phone (or after reinstalling): copy this text → *Settings → Data → "Restore from clipboard"*. Records from the copy are added to the existing ones; if a record for some date already exists, it is replaced by the value from the copy. Other records are not touched.

Make a copy before changing your phone, reinstalling or deleting the app.

---

## Free plan limits

According to [expo.dev/pricing](https://expo.dev/pricing) as of October 2026, the free EAS Build plan has these limits:

- up to **15 Android builds per month** (the counter resets monthly);
- **low queue priority** — waiting can take a long time;
- **45 minutes** per build (more than enough).

To avoid wasting builds: before each one run `npx expo-doctor` and `npm test`, and if you change things often, use [fast development](#fast-development-with-live-reload). Always check the current limits on the website.

The alternative to the cloud is a local build (`eas build --platform android --profile preview --local`). It needs the Android SDK and NDK installed and is officially supported on macOS and Linux, but not on Windows. For most cases the cloud build is simpler.

---

## Google's new rule for "sideloaded" APKs

Google is introducing **Android developer verification**: over time, only apps from verified developers will be installable on certified devices. As of October 2026 (according to [Google's official page](https://developer.android.com/developer-verification)):

- **30 September 2026** — the protection started for users in **Brazil, Indonesia, Singapore and Thailand**;
- **globally** — in **2027**;
- for advanced users there is an "advanced flow" for installing unverified apps;
- for hobbyists and for sharing with family, Google offers a free **"limited distribution" account**: up to 20 devices, no government documents needed (you need a Google account with two-step verification and a payment profile). Details: [developer.android.com/developer-verification/guides/limited-distribution](https://developer.android.com/developer-verification/guides/limited-distribution).

**What it means for you:** in Ukraine nothing changes for now, and installing your own APK works as described above. If the restrictions reach your region in 2027, use the free limited-distribution account or the advanced flow. Google's rules may change, so check the official page.

---

## Fast development with live reload

Building an APK for every small change takes a long time. For frequent changes make a **development build** (once) — a separate app that connects to the computer and updates instantly:

```bash
eas build --platform android --profile development
```

Install the resulting `.apk` on the phone (as in step 9), then on the computer run:

```bash
npx expo start --dev-client
```

The phone and the computer must be on the same Wi-Fi network. Open the installed development app and it connects to the computer; code changes appear on the phone's screen within seconds.

**Why not Expo Go?** The ready-made Expo Go app works only with a certain SDK version (in the store it sometimes lags behind the newest one) and doesn't support extra native modules. We'll need them, for example, for Health Connect (the watch). That's why this project doesn't use Expo Go.

---

## If something goes wrong

**How to report an error.** On the build page at expo.dev, open the step marked in red (*Install dependencies*, *Run gradlew* or *Bundle JavaScript*), copy the last 30–40 lines of the log and [open an issue](https://github.com/MaletsTaras/sleep-tracker/issues) with them.

| Problem | What to do |
|---|---|
| `npm install`: `EBADENGINE` or "Unsupported engine" | Node.js is too old. Install version 22.13 or newer |
| `npm install`: `ERESOLVE unable to resolve dependency tree` | Run `npm install --legacy-peer-deps`, then `npx expo install --fix` |
| `eas` is "not recognized as a command" | Close and reopen the terminal; or use `npx eas-cli@latest …` |
| PowerShell: "running scripts is disabled" | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` or use `cmd` |
| EAS complains about uncommitted changes in git | Run the build with `EAS_NO_VCS=1` set (see step 7) |
| Build fails at *Install dependencies* | Almost always incompatible package versions. Run `npx expo install --fix` and `npx expo-doctor`, fix the notes and start the build again |
| Build fails at *Run gradlew* | Send the end of the log — this is a question about the code or the settings |
| Build fails at *Bundle JavaScript* | An error in the app's code (JavaScript). Send the error text |
| A message about the build limit being used up | The free builds for this month are gone. Wait for next month, build locally (see above) or switch to a paid plan |
| Android: "App not installed" | See [Updating the app](#updating-the-app): the signing key or the package differs, or there is not enough space on the phone |
| Android: installation is blocked | Allow "Install unknown apps" for the browser or Files (step 9) |
| The app closes right after launch | Take a screenshot or describe what you see. If you see a "Couldn't start" screen with a "Try again" button, copy the error text from it |
| Reminders don't arrive | Check the permission (*Settings → Reminders*). On some phones (Xiaomi, Huawei, Samsung, etc.) turn off battery saving for the app, otherwise the system delays or cancels them |
| Dates or times are "shifted" | The app counts in the phone's local time; check that the phone's time zone is correct |

Useful commands: `eas whoami` (who is signed in), `eas build:list` (list of builds), `eas credentials` (signing keys), `npx expo-doctor` (project check).
