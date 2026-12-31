# ZRains

Modular Violentmonkey userscript UI for `rain.gg` with live GitHub reloading and a draggable `✦` launcher button.

## Structure
- `zrains.user.js` — Thin Violentmonkey loader (`0.4.0`)
- `src/core.js` — Core runtime, draggable `✦` launcher button, open/close panel, and logger
- `src/modules/cases.js` — DOM-synced Daily / Weekly / Monthly case timer tracker & auto-open module
- `src/modules/claims.js` — Auto Claim module
- `src/modules/rains.js` — Rain Watch module

## Install
**[Install ZRains](https://raw.githubusercontent.com/Ziro2/ZRains/main/zrains.user.js)**

1. Add Violentmonkey or Tampermonkey to your browser. Use only one of them for ZRains, or everything gets clicked twice.
2. Click the link above and confirm the install.
3. Reload `rain.gg`, then click the `✦` button.

Tampermonkey on Chrome or Edge may also need **Allow User Scripts** (or Developer mode) turned on in the extension settings.

## Updates
- Changes in `src/` load on the next page reload (with **Live GitHub Sync** on).
- Changes to `zrains.user.js` reach installed copies through the manager's update check, but only if `@version` is raised.
