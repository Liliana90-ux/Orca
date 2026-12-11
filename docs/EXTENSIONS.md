# Extensions (Beta) — capability documentation

Orca Browser loads **unpacked Chrome-compatible extensions** from a local folder.
This document states exactly what works, what does not, and why — no store, no
simulated UI.

## What is supported

- **Format:** an unpacked extension directory containing `manifest.json`
  (MV2 or MV3). `.crx` files and the Chrome Web Store are **not** supported by
  the underlying engine.
- **Installation:** *Load unpacked* in Settings → Extensions, or
  `Extensions → Add`. The folder is read from disk by the host; the extension
  runs in the browser process.
- **Listing:** name, version, description, author, manifest version,
  permission warnings, and path are shown on the Extensions page. These values
  come from the extension's manifest.
- **Removal:** unload and forget the extension. Its data stays in the profile
  until *Clear browsing data* removes site data.
- **Sessions:** extensions load in the persistent session. Private tabs use a
  separate non-persistent session and therefore do not load extensions.

## APIs that work (host-supported subset)

| Area | Notes |
|---|---|
| `extension.getURL` | Maps extension paths to `chrome-extension://` URLs. |
| `extension.getBackgroundPage` | MV2 background pages only. |
| `management.getAll` / `get` / `getSelf` | Read extension metadata. |
| `management.getPermissionWarnings*` | Powers the permission list in the UI. |
| `runtime.getBackgroundPage` / `getManifest` / `getPlatformInfo` / `getURL` | MV3 service workers use `runtime.getURL`; background page access is MV2-only. |
| `runtime.connect` / `sendMessage` / `onMessage` / `onConnect` | Real messaging between pages and background scripts. |
| `runtime.onStartup` / `onInstalled` / `onSuspend` | Lifecycle events. |
| `scripting.*` | Content-script injection APIs. |
| `storage.*` | `local`, `sync`, `managed` (where the host session supports them). |
| `content_scripts`, `host_permissions`, `background`, `action`, `browser_action` | Manifest keys honored by the host. |
| `devtools.*` | DevTools extensions (devtools panel APIs). |

## What is NOT supported (do not promise it)

- **Chrome Web Store installs**, `.crx` sideloading, auto-updates.
- **Enable / disable toggle** — the host exposes unload/reload only. The UI
  therefore offers *Remove* and *Reload*, and documents this.
- **Arbitrary Chrome APIs** — anything outside the table above (e.g. `tabs`,
  `windows`, `declarativeNetRequest`, `sidePanel`, most `chrome.*` namespaces)
  is not implemented by the host. Extensions relying on them will load but
  their dependent features will not run; the Extensions page shows the host's
  supported list so users can judge before installing.
- **Extensions on Android** — Android System WebView has no extension runtime.
  The Extensions page is hidden on Android.
- **MV3 service-worker background pages** — `runtime.getBackgroundPage()` returns
  nothing for MV3; use `runtime.getURL` / `runtime.sendMessage` instead.

## Honest UI copy (used in the product)

> Extensions Beta — Orca loads unpacked Chrome-compatible extensions from a
> local folder. There is no store, no auto-update, and no enable/disable switch;
> remove an extension to turn it off. Not every Chrome API is available; see the
> capability list in Settings → Extensions → About extensions.

## Privacy note

Installed extensions run with the permissions their manifest declares. Orca
shows those permission warnings and does not grant additional host access.
Removing an extension unloads it immediately; its stored data can be cleared
with *Clear browsing data*.
