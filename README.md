# ZRains

Modular Violentmonkey userscript UI for `rain.gg`, with a draggable lightning-Z launcher and a compact status bar that expands into the full controls panel.

## Structure
- `zrains.user.js` — Thin Violentmonkey loader (`0.5.0`)
- `src/core.js` — Core runtime, branded launcher, compact status bar, expandable controls panel, and logger
- `src/modules/cases.js` — DOM-synced Daily / Weekly / Monthly case timer tracker & auto-open module
- `src/modules/claims.js` — Auto Claim module
- `src/modules/rains.js` — Rain Watch module
- `assets/zrains-icon.png` — Lightning-Z icon (embedded in `src/core.js`)

## Interface
- Click the standalone lightning-Z mark to slide the status pill out of it or back in.
- Click the compact bar to open the full controls panel.
- Close the full panel to return to the compact bar.
- Drag the lightning-Z mark to reposition the launcher and compact bar.

The interface uses restrained graphite surfaces, warm gold accents, subtle motion, and respects reduced-motion preferences.

## Install
**[Install ZRains](https://raw.githubusercontent.com/Ziro2/ZRains/main/zrains.user.js)**

1. Add Violentmonkey or Tampermonkey to your browser. Use only one of them for ZRains, or everything gets clicked twice.
2. Click the link above and confirm the install.
3. Reload `rain.gg`, then click the lightning-Z button.

Tampermonkey on Chrome or Edge may also need **Allow User Scripts** (or Developer mode) turned on in the extension settings.


## Dynamic Island (v0.6.3)
The compact ZRains pill displays the earliest known Daily, Weekly, or Monthly case cooldown. It updates once per second, prioritizes a ready case, and switches to the next soonest case as timers expire. Click the pill to open the existing controls panel. The launcher and pill use the selected high-resolution angular Z artwork embedded in the UI.
