# ZRains

Modular Violentmonkey userscript UI for `rain.gg` with live GitHub reloading.

## Structure
- `zrains.user.js` — Thin Violentmonkey loader (install once)
- `src/core.js` — Core state, scheduler, logger, and floating UI overlay
- `src/modules/claims.js` — Auto Claim module
- `src/modules/cases.js` — Auto Cases module
- `src/modules/rains.js` — Rain Watch / alert module

## Setup
1. Upload these files to `https://github.com/Ziro2/ZRains` (`main` branch).
2. Install Violentmonkey in your browser.
3. Open the raw link to `zrains.user.js` and click **Confirm installation**.
   `https://raw.githubusercontent.com/Ziro2/ZRains/main/zrains.user.js`
4. Visit `rain.gg`. Whenever you push edits to `src/` on GitHub, just **reload the page** to pull the latest code (with **Live GitHub Sync** enabled in the UI).
