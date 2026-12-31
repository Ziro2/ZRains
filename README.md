# ZRains

Modular Violentmonkey userscript UI for `rain.gg` with live GitHub reloading and a draggable `✦` launcher button.

## Structure
- `zrains.user.js` — Thin Violentmonkey loader (`0.3.0`)
- `src/core.js` — Core runtime, draggable `✦` launcher button, open/close panel, and logger
- `src/modules/cases.js` — DOM-synced Daily / Weekly / Monthly case timer tracker & auto-open module
- `src/modules/claims.js` — Auto Claim module
- `src/modules/rains.js` — Rain Watch module

## Setup
1. Upload/push all files to `https://github.com/Ziro2/ZRains` (`main` branch).
2. Install or update `zrains.user.js` in Violentmonkey from:
   `https://raw.githubusercontent.com/Ziro2/ZRains/main/zrains.user.js`
3. Reload `rain.gg` — the draggable `✦` button appears automatically; click it to open/close the panel, and reload anytime after updating `src/*.js` on GitHub.
