# ATLAS — Personal Life Operating System

ATLAS is an offline-first, independently installable personal productivity and life-tracking application for **Windows Desktop** (Tauri 2 + SQLite), **Android** (Capacitor + SQLite, plus installable PWA), and **Desktop Browsers** (PWA + IndexedDB).

Each installation maintains its own completely isolated local database with zero external backend or cloud account required.

---

## Core Modules

- **Overview Bento Dashboard**: Time-aware greeting, daily & cumulative KPIs, weekly study bar chart, subject distribution donut chart, animated Today's Habits checklist, Active Goals progress, Recent Activity feed, and widget visibility customization.
- **Learning & Subject Detail**: Unlimited user-created subjects with custom categories, icons, colors, daily targets, topic checklists with notes, study session logs, daily/weekly charts, archiving, and soft-deletion that preserves historical analytics.
- **Habits**: Unlimited daily/weekly habits, interactive weekly calendar matrix, streaks, 30-day heatmap, historical check-ins, and sleep duration tracking.
- **Goals**: Unlimited goals with categories, priorities, deadlines, milestones, and auto-calculated or manual progress bars.
- **Analytics**: Live Recharts visualizations for daily study hours (`7d`/`14d`/`30d`), weekly trends, 30-day productivity, subject distribution, habit adherence, sleep consistency, goal progress, and a 91-day activity heatmap.
- **Calendar**: Monthly and weekly views aggregating study sessions, habit completions, goal deadlines, journal entries, and personal events.
- **Journal**: Minimal Markdown journal with live preview, mood selection, searchable tags, and historical entries.
- **Focus Timer**: 25/5/15 Pomodoro presets and custom timer durations with subject/topic binding and automatic study session logging.
- **Settings, Backup & Restore**: Dark/Light theme toggle, profile targets, JSON full backup export, Study Sessions CSV export, validated JSON backup import with overwrite confirmation, automatic local Restore Points, and Demo vs. Personal clean-slate controls.

---

## Local-First Storage Architecture

ATLAS automatically detects the runtime environment via `src/services/storageService.ts` and `src/services/storage/`:

| Platform | Storage Engine | Isolation |
| --- | --- | --- |
| **Windows Desktop (Tauri 2)** | Native SQLite (`sqlite:atlas.db` via `@tauri-apps/plugin-sql`) | Stored locally in each user's Windows AppData folder |
| **Android App (Capacitor)** | Native SQLite (`atlas_local_db` via `@capacitor-community/sqlite`) | Stored locally in Android private app storage |
| **Browser / Installed PWA** | IndexedDB (`atlas_life_os_db` via `src/services/storage/indexedDbAdapter.ts`) | Stored locally per browser profile |

- **Automatic Migration**: On startup, `hydrateAtlasState()` automatically migrates any existing `localStorage` (`atlas_life_os_v1`) data into SQLite or IndexedDB without data loss.
- **Restore Points**: Before importing a backup JSON or clearing the workspace, ATLAS automatically creates a local snapshot so previous backups can be restored in **Settings**.

---

## Project Structure

```text
├── src/
│   ├── components/
│   │   ├── charts/        # Recharts visualizations & heatmap
│   │   ├── forms/         # Modals for Subjects, Habits, Goals, Study & Sleep logs
│   │   └── ui/            # Reusable design-system primitives
│   ├── data/              # Isolated demo dataset & clean-slate factory
│   ├── hooks/             # Centralized AtlasStoreProvider & hydration
│   ├── layouts/           # Collapsible desktop sidebar + mobile navigation
│   ├── pages/             # All 9 modules + SubjectDetailPage
│   ├── services/
│   │   ├── storage/       # Platform detection, SQLite & IndexedDB adapters
│   │   └── storageService.ts
│   ├── types/             # TypeScript domain models
│   └── utils/             # Date math, analytics, validation, icons & colors
├── src-tauri/             # Tauri 2 Windows desktop app (Rust + SQLite + NSIS/MSI config)
├── android/               # Capacitor Android project (Gradle + SQLite + launcher icons)
├── public/                # PWA manifest & generated PNG/SVG app icons
├── capacitor.config.ts    # Capacitor app configuration (com.atlas.lifeos)
└── vite.config.ts         # Vite + Tailwind v4 + Workbox Service Worker (vite-plugin-pwa)
```

---

## Development & Web/PWA Build

### Prerequisites (Developers Only)

- **Node.js** 20+ and **npm** 10+

> End users installing the generated Windows `.exe`/`.msi` or Android `.apk` do **not** need Node.js, Python, npm, VS Code, or internet access.

### Commands

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type-check & build production web + PWA bundle (outputs dist/ + dist/sw.js)
npm run build

# Lint codebase
npm run lint

# Preview the offline-capable production build locally
npm run preview
```

---

## Building Standalone Installers

### 1. Windows Installer (`.exe` & `.msi`) via Tauri 2

**Build Machine Prerequisites (Windows):**
- [Rust](https://rustup.rs/) (`rustc` + `cargo`)
- [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (Desktop development with C++)
- Microsoft Edge WebView2 (pre-installed on Windows 10/11)

**Generate the standalone Windows installers:**

```bash
npm run tauri:build
```

**Output installers (ready to send to Windows users):**
- NSIS Setup `.exe` (with Desktop shortcut, Start Menu entry, and taskbar support):
  `src-tauri/target/release/bundle/nsis/ATLAS_1.0.0_x64-setup.exe`
- Windows Installer `.msi`:
  `src-tauri/target/release/bundle/msi/ATLAS_1.0.0_x64_en-US.msi`

To run the desktop app in development mode:

```bash
npm run tauri:dev
```

---

### 2. Android APK via Capacitor

#### Option A: Cloud Build via GitHub Actions (No Local Android SDK Needed)

1. Push this repository to GitHub (`main` or `master` branch).
2. Open the **Actions** tab in your GitHub repository → select **Build Android APK** (`.github/workflows/build-android-apk.yml`).
3. Click the completed run (or click **Run workflow**) and download the **`ATLAS-Android-APK`** artifact (`ATLAS-debug.apk`).
4. Transfer `ATLAS-debug.apk` to your Android phone and tap it to install (allow **Install unknown apps** when prompted).

#### Option B: Local CLI Build

**Build Machine Prerequisites:**
- **JDK 17+** (or JDK 21)
- **Android SDK** (via Android Studio or Android Command-Line Tools) with `ANDROID_HOME` configured

**Sync the latest web build into the Android project:**

```bash
npm run android:sync
```

**Build an installable Android APK from CLI:**

```bash
# Debug APK (quick testing / sideloading)
cd android
./gradlew assembleDebug
# Output: android/app/build/outputs/apk/debug/app-debug.apk

# Release APK (sign with your keystore before distributing to others)
./gradlew assembleRelease
# Output: android/app/build/outputs/apk/release/app-release-unsigned.apk
```

Or open the Android project in Android Studio (`Build > Build Bundle(s) / APK(s) > Build APK(s)`):

```bash
npm run android:open
```

---

### 3. Installable Offline PWA (Browser / Android Chrome / Edge)

1. Build the static bundle: `npm run build` (generates `dist/manifest.webmanifest`, PNG icons, and Workbox `dist/sw.js`).
2. Serve `dist/` over HTTPS (or `http://localhost` for local testing).
3. In Chrome/Edge on Windows or Android, choose **Install ATLAS** / **Add to Home Screen**. Once installed, all assets precached by the service worker run offline with IndexedDB persistence.
