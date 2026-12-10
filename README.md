# Orca Browser

Orca Browser is a cross-platform browser shell built around the existing Orca React interface. This repository now contains two native browser hosts:

- **Windows:** Electron `BaseWindow` + one Chromium `WebContentsView` per Orca website tab.
- **Android:** one native Android `WebView` per Orca website tab, positioned over the React viewport by a small JavaScript bridge.

The React UI, themes, tab chrome, new-tab page, mascot elements, and local preference storage remain shared.

## Current implementation

- Address-bar input opens HTTP and HTTPS URLs in a real browser engine.
- Plain-text input is sent to the selected search provider as a real search URL.
- Site navigation and page titles update the Orca tab and saved history state.
- Back, forward, and reload are connected to the native page surface.
- Windows uses a persistent Electron session partition for cookies and downloads.
- Windows downloads are saved into the user's Downloads directory.
- Android downloads are handed to Android `DownloadManager`, saved in Downloads, and polled for progress/status updates.
- Actual native download progress is reflected in Orca's Downloads panel on both platforms.
- Orca tab/preferences state remains stored by the existing local-storage persistence layer.
- Sleeping a tab closes its native page instance to release page memory; reopening it reloads the saved URL and React-managed history, but does not restore in-page form or scroll state.
- Common keyboard shortcuts: `Ctrl+L`, `Ctrl+T`, `Ctrl+W`, `Ctrl+R`, `Ctrl+Shift+T`.

## Windows development

Requirements: Node.js 22 LTS (or a Vite 7 compatible Node release), npm, and Windows for the native Windows packaging step.

```bash
npm install
npm run desktop:dev
```

To create Windows installers:

```bash
npm run dist:win
```

The installer and portable executable are written to `release/` by electron-builder. Windows code signing is not configured, so Windows may display its normal unsigned-app warning.

## Android development

Requirements: Android Studio, Android SDK Platform 35, JDK 17, and a Gradle 8.9-compatible installation.

1. Install JavaScript dependencies with `npm install`.
2. Build and copy the web UI into the Android assets directory:

   ```bash
   npm run android:assets
   ```

3. Open the `android/` directory in Android Studio, allow Gradle sync, then run the `app` configuration on a device or emulator.

Alternatively, when Gradle is available on PATH:

```bash
npm run android:debug
```

The debug APK is created at `android/app/build/outputs/apk/debug/app-debug.apk`.

## Important implementation boundaries

This is the first native-browser integration pass, not a finished commercial browser release.

- Windows and Android retain separate native page instances per website tab. Android page instances are WebViews backed by the Android System WebView provider, so their rendering/version can differ from the Chromium version bundled by Electron.
- The existing Orca Shield counters and “Simulate ad blocked” control are prototype UI only. A real request-filtering engine and maintained filter-list updates have **not** been integrated.
- The Downloads popover's “Add sample download” control is a demo control. Actual website downloads use the native download paths described above and update the panel.
- Dedicated bookmark management, extension execution, account sync, private/incognito profiles, permissions prompts, file chooser support, and full multi-window/tab-process isolation remain to be implemented.
- Android location, camera, microphone, notification, and file-picker permissions are not requested by this initial build. Sites that require those capabilities may not work fully.
- A browser preview served from an ordinary web browser cannot display arbitrary websites in its content pane. Run the Electron or Android host to test real browsing.

## Security notes

The Electron renderer has context isolation enabled and Node integration disabled. Website content is loaded in separate Electron `WebContentsView` instances with a persistent browser partition. The Android host uses a separate native WebView for websites; the JavaScript bridge is attached only to the local Orca UI WebView. Mixed content is disabled and Android Safe Browsing is enabled where the OS supports it.

Before a public release, perform dependency updates, permission review, security testing, crash testing, download validation, accessibility checks, and proper application signing.
