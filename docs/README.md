# Documentation

Developer and build documentation for Sleep Tracker. The project overview is in the [main README](../README.md).

| File | Language | What it covers |
|---|---|---|
| [APK.md](APK.md) | English (main) | How to build the APK with EAS, install it on a phone, update it, back up data, free-plan limits |
| [APK_ua.md](APK_ua.md) | Українська | Те саме українською |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Українська | How the code is organized, how statistics are computed, where to add things |
| [ROADMAP.md](ROADMAP.md) | Українська | Watch integration (Da Fit → Health Connect), internet tips feed, other ideas |

Versions: the English and Ukrainian APK guides are kept in sync. `ARCHITECTURE.md` and `ROADMAP.md` are still Ukrainian only.

The tips feed format is described in `src/tips/remote.ts`; the feed itself is `feed/tips.json`.
