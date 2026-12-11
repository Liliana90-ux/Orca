# Feature completion report — Orca Browser v0.3.0

Branch: `arena/ddf91e59-orca`
Baseline commit: `ce11f19` (prototype archive)
Implementation commits: `06e1f7c`, `4de29fe`, and subsequent.

Verification performed in this sandbox: `tsc --noEmit` (0 errors),
`vite build` (success), `vitest run` (12 tests passing), `node --check` on
`electron/main.cjs` and `electron/preload.cjs`. Device behaviour is **not**
claimed — see `docs/DEVICE-QA.md`.

### Continuous integration (`.github/workflows/build-orca.yml`)

Green on the branch head. Three jobs:

- **verify** — `npm ci`, `npm run typecheck`, `npm run test`, `npm run build`.
- **windows** — `electron-builder --win nsis` and `--win portable`. The job
  fails if fewer than two `.exe` outputs appear, and checks that
  `release/win-unpacked/resources/app.asar` exists and is non-empty.
  Produced: `Orca Browser Setup 0.3.0.exe` (NSIS installer) and
  `Orca Browser 0.3.0.exe` (portable).
- **android** — `gradlew assembleDebug` + `assembleRelease`. The job fails if
  fewer than two APKs appear, and unpacks each APK to confirm
  `assets/www/index.html` is present and contains the same marker string as
  `dist/index.html` (i.e. the shipped binary carries the latest web bundle).
  Produced: `orca-debug-0.3.0.apk`, `orca-release-0.3.0.apk`.

Artifact names: `orca-web`, `orca-windows`, `orca-android`.

## Windows

| Requirement | Status | Evidence |
|---|---|---|
| Conventional chrome: tab strip, favicons/titles/close, + button | Done | `Chrome.tsx` `TabStrip` |
| Address + search bar, engine switch | Done | `Omnibox` + `SEARCH_ENGINES` |
| Back / forward / reload / stop | Done | `Toolbar` + `useOrca` actions |
| Home / bookmark / downloads / extensions / three-dot menu | Done | `Toolbar`, `OrcaMenu` |
| New tab page (search, engine, shortcuts, clock, wallpaper, buddy) | Done | `NewTabPage` |
| File/Edit/View removed | Done | `Menu.setApplicationMenu(null)`; no such strings in UI |
| Context menus (tab, page, bookmark) | Done | `ContextMenu`, `buildPageContextMenu` |
| Real navigation / search / history | Done | per-tab `WebContentsView`, `recordHistory` |
| Tabs, session restore, private tabs | Done | `useOrca` + `persist:orca-browser` / `orca-private` |
| Bookmarks (folders + bar) | Done | `BookmarksPage`, `BookmarksBar` |
| Real downloads + progress | Done | `will-download` + `orca:download-progress` |
| Private browsing | Done | separate session, no history |
| Find in page | Done | `webContents.findInPage` + `found-in-page` |
| Zoom | Done | per-tab zoom factor |
| Permissions (real requests, per-site) | Done | `setPermissionHandler` + IPC |
| Site data / cookies / clear data | Done | `orca:clear-data`, cookie APIs |
| External links | Done | `shell.openExternal` for non-http schemes |
| SSL errors | Done | `certificate-error` denies and reports |
| Keyboard shortcuts | Done | `useOrca` + `before-input-event` forwarding |
| Loading indicators | Done | `did-start/stop-loading` + progress bar |
| Error pages | Done | `net::ERR_*` + `render-process-gone` + `BrowserSurface` |
| Secure sandbox | Done | `contextIsolation`, `sandbox`, no Node in page |
| Extensions Beta (real management) | Done | `ses.extensions`, persisted list, load/remove/reload |
| Settings (all categories, persisted, reset) | Done | `SettingsPage` sections + `resetToDefaults` |
| Eight mini-games | Done | 2 original + 6 restored; all playable |
| Responsive viewport | Done | `ResizeObserver` → `setBounds` |
| Reset to default | Done | `resetToDefaults` |
| Installer | Built by CI | `npm run dist:win` / `--portable` |

## Android

| Requirement | Status | Evidence |
|---|---|---|
| Native-feeling mobile browser | Done | `MobileToolbar`, `TabOverview`, `OrcaMenu` |
| Address bar / tab switcher / bookmarks / downloads / menu / settings | Done | same components, `MainActivity` bridge |
| Extensions where supported | Honest | page disabled on Android (WebView limitation) |
| Android back-button integration | Done | `onBackPressed` → page history → `orca:android-system-back` |
| Responsive layouts / orientations | Done | `configChanges` + ResizeObserver bounds |
| Real downloads | Done | `DownloadManager` + progress poller |
| Permissions | Done | runtime grants + `orca:android-permission` |
| Private tabs | Done | no history write; WebView cache clear |

## Known limitations

- Donate destination pending owner info (`docs/DONATE.md`).
- No Chrome Web Store / `.crx`; no extension enable/disable (`docs/EXTENSIONS.md`).
- Android WebView cannot run extensions.
- Sync is manual export/import.
- Device QA pending (`docs/DEVICE-QA.md`).

## Original assets preserved

- Orca logo, launcher icon, palette/mode system, wallpaper set, buddy system
  (Pod, Nimbus, Bolt, Mika), confetti, `BuddyParade`, `EchoGame`, `AspectGame`.
- `SettingsDrawer` and `Popovers` were superseded by the conventional
  `SettingsPage` and `Chrome` popovers; their functionality (settings sections,
  shield picker, buddy picker, downloads) was ported, not discarded.
