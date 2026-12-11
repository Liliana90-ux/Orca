# Orca Browser

> The browser that respects your attention. No AI. No bloat. Just smooth.

Orca is a cross-platform browser for **Windows** and **Android**, built on real
rendering engines (Chromium via Electron on Windows, Android System WebView on
Android). It ships with a conventional browser interface, real settings, real
downloads, real extensions (Beta), and a small offline arcade of eight mini-games.

---

## Status

| Item | State |
|---|---|
| Windows desktop browser | Source complete; installers built by GitHub Actions (`dist:win`, `dist:win:portable`) |
| Android browser | Source complete; APK built by GitHub Actions (`android:debug` / `android:release`) |
| Rendering engines | Electron 45 (Windows), Android WebView (API 24–35) |
| Extensions | Beta — unpacked Chrome MV3 extensions only (see *Extensions* below) |
| Sync | Manual export / import of bookmarks, history, settings |
| Donate / Support | Placeholder page — destination URL requires owner information (see below) |
| Device QA | Pending on real Windows / Android hardware (see `docs/DEVICE-QA.md`) |

---

## Architecture

```
src/
  state/useOrca.ts        Single controller hook: tabs, navigation, history,
                          bookmarks, downloads, extensions, permissions,
                          settings, easter eggs, keyboard shortcuts.
  components/
    Chrome.tsx            Tab strip, omnibox, toolbar, mobile toolbar,
                          menu, find bar, context menus, bookmarks bar,
                          tab overview, buddy corner, toasts, permission banner.
    InternalPages.tsx     Settings, Bookmarks, History, Downloads, Arcade,
                          About, Donate (all internal pages).
    TabContent.tsx        Routes a tab's current page to its renderer.
    games/ArcadeGames.tsx Six restored games plus the two originals.
    games/EchoGame.tsx    Offline sonar game (original).
    games/AspectGame.tsx  Reshaping puzzle platformer (original).
    Icons.tsx             Inline SVG icon set.
  platform/
    BrowserSurface.tsx    WebContentsView / WebView host with ResizeObserver
                          geometry reporting and a rendered error page.
    runtime.d.ts          Host bridge type contracts.
electron/
  main.cjs                Windows host: per-tab WebContentsView, sessions,
                          shield, permissions, downloads, extensions, IPC,
                          page context menus, keyboard forwarding.
  preload.cjs             contextBridge surface (`window.orcaDesktop`).
android/app/src/main/
  java/com/orca/browser/MainActivity.java  Android host: per-tab WebView,
                          downloads via DownloadManager, permissions, back key.
  AndroidManifest.xml     Permissions and activity configuration.
  res/                    Launcher icon and theme.
```

### Layer separation

- **UI** (`src/components`, `src/App.tsx`) — React, no engine knowledge beyond
  the bridge contract.
- **Engine** (`electron/`, `android/`) — one WebContentsView / WebView per tab,
  real Chromium navigation, sessions, downloads, permissions.
- **Tabs / navigation** (`src/state/useOrca.ts` + `BrowserSurface.tsx`).
- **Extensions** (`electron/main.cjs`, `extensions` section of `useOrca.ts`).
- **Settings** (`InternalPages.tsx` settings sections, persisted to
  `localStorage` via `migratePersistedState`).
- **Storage** (`src/data/defaults.ts` factories + migration).
- **Downloads** (native downloads on Windows, Android DownloadManager).
- **Privacy** (`OrcaShield`, HTTPS-only, cookie policy, site data).
- **Platform** (`src/platform/runtime.d.ts`, `prepare-android.mjs`).

---

## Features

### Real browsing (no simulated navigation)

- URL bar with search detection, per-site engine switching, HTTPS-only upgrade.
- Back / forward / reload / stop with real Chromium history per tab.
- Per-tab rendering: a real `WebContentsView` (Windows) or `WebView` (Android)
  attached to the tab's measured rectangle.
- Favicon / title / loading / blocked-count updates from engine events.
- Error pages for failed navigation; renderer-crash recovery (tab "stuck" state
  with Reload / Restore).
- Session restore (windows → tabs) on launch; private tabs in a separate
  non-persistent session.
- Find in page (Windows `webContents.findInPage`, Android `findAllAsync`).
- Zoom (Windows per-tab zoom factor, Android text zoom + CSS zoom).
- Real downloads to a user-visible folder with progress and completion events.
- Clear browsing data (cache, cookies, history, downloads, bookmarks).
- Bookmarks (folders + bar), history (search + cleanup), shortcut manager.
- Orca Shield: EasyList/EasyPrivacy-style host blocklist + heavy-element rules,
  per-site disable, credits in About. Request-blocking happens in the native
  session (`onBeforeRequest`), so it applies to real network traffic.
- Permissions: real Chromium permission requests surfaced to the UI with
  remember-per-site decisions; Android runtime permission grants.
- Eight keyboard shortcuts (see `useOrca.ts`), forwarded from the page view to
  the UI window on Windows.

### Extensions (Beta)

Orca loads **unpacked Chrome-compatible extensions** (MV3 or MV2) from a local
folder. Electron's extension support is a subset of Chrome: `devtools.*`,
`extension.getURL/getBackgroundPage`, `management.getAll/get/getSelf/
getPermissionWarnings*`, `runtime.*`, `scripting.*`, `storage.*`, and content
scripts / host permissions. There is **no Chrome Web Store**, no `.crx`
installation, and no enable/disable toggle (Electron exposes no enable API —
unloading and reloading is the honest way to stop an extension). The Extensions
page documents this in-product and in `docs/EXTENSIONS.md`.

### Settings (persisted, real behaviour, reset to default)

Appearance (palette, mode, wallpaper, density, buddy, compact bar),
New Tab (search engine, shortcuts, clock), Privacy (shield, HTTPS-only,
cookies, clear data, permissions), Search (engine + safe search),
Downloads (folder policy, ask-before-download), Extensions, Sync
(export/import), Language (UI language forwarded to the host spell checker),
About, and the Arcade. Every section mutates real state; **Reset to defaults**
recreates the default state.

### Mini-games (Easter egg: tap Settings 8×)

1. **Echo** — offline sonar game (original).
2. **Reconnect** — rotate pipes to restore the current.
3. **Aspect** — puzzle platformer that reshapes when the viewport resizes (original).
4. **Pop-Up Panic** — dismiss the popup flood before the browser drowns.
5. **RAM Garden** — grow memory and prune leaked tabs.
6. **Tracker Tag** — evade trackers through the web.
7. **Deep Dive** — bottom-of-the-page descent (hidden entry point).
8. **Barrel Roll** — secret combo roll.

All eight are genuinely playable and score is reported to the host state.

---

## Building

```bash
npm install
npm run build          # Vite single-file build → dist/index.html
npm run test           # vitest
npm run typecheck      # tsc --noEmit

npm run dist:win       # Windows installer (electron-builder NSIS)
npm run dist:win:portable
npm run android:debug   # → android/app/build/outputs/apk/debug/app-debug.apk
npm run android:release
```

Android also copies `dist/` into `android/app/src/main/assets/www/`
(`android:assets`). A GitHub Actions workflow builds both platforms on push to
the artifact branch.

---

## Platform limitations (genuine)

- **Android has no extension support** — Android System WebView does not support
  Chrome extensions. The Extensions page is disabled on Android and says so.
- **No Chrome Web Store / `.crx`** on Windows — unpacked folders only.
- **No enable/disable for extensions** — Electron exposes unload/reload only.
- **Extensions require a persistent session**; private tabs cannot load them.
- **Sync is manual export/import**, not a server sync (no account, no telemetry).
- **No built-in PDF / reader modes** beyond the engine defaults.
- **Shield blocklist is bundled**, not auto-updated from EasyList (credits and
  license notes are in About).
- **Android WebView is not Chromium-on-desktop**; rendering differences vs.
  Windows are expected and tested on device.
- **Donate destination is not configured** — see `docs/DONATE.md`.

---

## Donate / Support

The original repository did not contain a donation destination. The in-product
Donate page currently renders an honest "waiting for owner information" state
(`src/config.ts` exports `DONATION_URL = ''` and `DONATION_REQUIRED_INFO`).
**Owner action required:** provide the destination URL (and optional platform /
display name) and it will be wired into `src/config.ts` + the Donate page.

---

## Privacy

- No telemetry by default. No analytics calls.
- No AI features are shipped; the product contains no AI calls.
- Orca Shield blocks requests in the native session; blocked counts are
  per-tab and reported to the UI.
- Permissions are per-site and stored locally.

---

## License / Credits

Orca Browser UI assets and the arcade are original work for this project.
Engine: Electron (Windows) and Android System WebView (Android).
Filter-list rules are derived from EasyList/EasyPrivacy conventions; credits
appear in the About page.
