# Device QA checklist

The sandbox used to build Orca cannot run an Electron window (no X server) or
an Android emulator (no Java/Gradle). Therefore the following checks are
**device-only** and must be executed on real hardware before claiming release
quality. This file is the checklist; nothing here is claimed as verified.

## Windows (installer from `dist:win`)

- [ ] Installer launches; no File/Edit/View menu (menu bar absent, Alt does not
      show it, no context menu in the UI window with those items).
- [ ] Open a website; content renders in the tab's rectangle; resize the window
      and confirm the page tracks the new size without clipping or scaling
      artifacts (ResizeObserver → `setBounds`).
- [ ] Tab strip: drag to reorder, close, middle-click, context menu
      (reload/mute/sleep/pin/duplicate), new-tab button, vertical rail when the
      window is narrow.
- [ ] Omnibox: URL navigation, search text, engine switch, Shield popover,
      bookmark star, downloads button.
- [ ] Back / forward / reload / stop behave with real history; stop halts a
      loading page.
- [ ] Downloads: start a real download, see progress, completion, open file /
      reveal in folder.
- [ ] Find in page: matches, next/previous, clear selection.
- [ ] Zoom: in/out/reset; per-tab zoom persists while switching tabs.
- [ ] Permissions: trigger camera/mic/notification/geolocation on a test page;
      the banner appears; allow/deny/remember works; revisit shows the stored
      decision.
- [ ] Orca Shield: block a known ad host; the per-tab blocked count increments;
      per-site disable restores the request.
- [ ] Extensions: load an unpacked MV3 extension; it appears in the list; its
      background script runs; remove it; reload it.
- [ ] Settings: every section changes real behaviour; reset to defaults works;
      relaunch restores state (session restore).
- [ ] Private tab: separate session, no history written.
- [ ] Arcade: all eight games open, are playable, and report scores.
- [ ] Keyboard shortcuts: Ctrl+T/W/L/F/R/0/+/- all work from both the UI
      window and a focused page (forwarded shortcuts).
- [ ] Error page: navigate to a dead host; the error page shows with Reload.
- [ ] Crash recovery: kill the renderer process; the tab shows "stuck" and
      Reload recovers it.

## Android (APK from `android:debug` / `android:release`)

- [ ] App launches into the new-tab page; the address bar is reachable.
- [ ] Navigate to a site; the WebView fills the available viewport; rotate the
      device and confirm the layout and viewport resize (portrait/landscape).
- [ ] Android back button: goes back in page history first, then leaves the tab,
      then exits the app.
- [ ] Tab switcher opens; tabs can be selected, closed, and a new tab added.
- [ ] Downloads: a real download completes and appears in Downloads with
      progress; the file lands in the system Downloads folder.
- [ ] Bookmarks / history / settings / menu are reachable and work.
- [ ] Extensions page is absent (or clearly disabled) — WebView cannot run
      extensions.
- [ ] Permissions: a camera/mic test page triggers the Android permission
      dialog; the Orca banner reflects the decision.
- [ ] SSL error: a bad-certificate page is blocked (no bypass).
- [ ] Private tab does not write history.
- [ ] All eight games are playable on a phone-sized viewport.

## Cross-platform

- [ ] Export / import round-trips bookmarks + history.
- [ ] Donate page states that the destination is pending owner information.
- [ ] No AI feature is present; no outbound telemetry calls occur (check the
      network panel for unknown hosts).
