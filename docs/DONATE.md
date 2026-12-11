# Donate / Support — owner action required

The product spec lists **Donate / Support** as a "small extra" and the in-product
Donate page must open a real destination. The original repository contained no
donation URL, platform, or account name (searched: `donat`, `support`, `paypal`,
`ko-fi`, `patreon`, `buymeacoffee`, `liberapay`, `open collective`, `sponsor` —
only npm funding metadata for unrelated packages).

## Current implementation (honest placeholder, not a fake button)

- `src/config.ts` exports:
  - `DONATION_URL = ''`
  - `DONATION_REQUIRED_INFO` = human-readable list of the missing fields
- `src/components/InternalPages.tsx` `DonatePage`:
  - If `DONATION_URL` is empty → renders a clear "waiting for owner information"
    panel with the required fields, and does **not** render a working external
    link button.
  - If set → renders a real `rel="noopener"` external link (and an in-app
    navigation to the URL).

## Owner must provide

1. **Destination URL** — the exact link the Donate button opens
   (e.g. `https://github.com/sponsors/<owner>`, `https://ko-fi.com/<name>`,
   `https://paypal.me/<name>`).
2. **Platform / label** (optional) — used for the button text, e.g. "GitHub
   Sponsors", "Ko-fi", "PayPal".
3. **Display name** (optional) — who receives the support.

## Wiring it up (one line)

```ts
// src/config.ts
export const DONATION_URL = 'https://example.com/donate';
export const DONATION_LABEL = 'Support Orca'; // optional
```

Nothing else in the product changes; the Donate page and the menu entry read
this constant. Until then the page deliberately shows the pending state rather
than pointing at an invented destination.
