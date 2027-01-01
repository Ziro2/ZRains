## v0.7.0
- Claims and rain alerts react to page changes in under a second instead of waiting for the next check.
- A CLAIM button that stays put is retried after 15s, 60s, then every 5 min. One alert per rain.
- Repeated log lines collapse into one with a counter.
- Auto Cases waits until you have been idle for 8s before switching pages; failed visits back off up to 30 min.
- Only one open tab does the clicking.
- Loader retries failed downloads and falls back to the last saved copy.

## v0.6.5
- The control panel now matches the pill and button and grows out of the button.

## v0.6.4
- The launcher button is now the only logo; the status pill slides out of it as one shape, and grows leftwards near the right screen edge.
- New icon with the glow haze removed (`assets/zrains-icon.png`).

## v0.6.3
- Replace the launcher and Dynamic Island mark with the selected high-resolution, screenshot-inspired angular Z artwork (option 2).
- Embed the artwork in the userscript UI so it renders without a separate asset fetch.

## v0.6.2
- Replace the launcher and Dynamic Island badge mark with the angular gold Z lightning logo traced from the user-provided UI reference screenshot.

## v0.6.1
- Use the exact `assets/zrains-mark.svg` artwork colors and paths for the launcher and Dynamic Island badge (no substitute mark).

# Changelog

## 0.6.0
- Added an obsidian-glass Dynamic Island pill with the original ZRains lightning-Z mark.
- The collapsed pill automatically highlights the earliest Daily, Weekly, or Monthly case cooldown.
- The countdown updates every second and switches to the next case when one becomes ready.
- Ready cases display `READY`; unknown cooldowns display `Syncing cases`.
- Preserved the existing case automation, Auto Claim, Rain Watch, and settings.

# Changelog

Changes in `src/` load on page reload (with Live GitHub Sync on). Changes to `zrains.user.js` need a higher `@version` to reach installed copies.

## 2026-12-31

### 0.5.0
- Checks every second (was every 15), and modules no longer wait for each other.
- Script files download in parallel.
- Timers also sync from the Claim dropdown, and the panel shows `live` or `counting` instead of seconds since the last read.
- Failed case visits retry after 10s, doubling up to 5 minutes.
- Shorter pauses between clicks, a wait for the Rewards button after reload, and a log line for each step.
- Auto Claim won't re-click the same button for 15 seconds.
- Auto Cases finds the green `OPEN` button however it's built, including in a window that's already open.

### Added
- Auto Cases goes to Rewards → Cases itself and opens ready cases.
- Loader `0.4.0`: modules now share the loader's window, for Tampermonkey support.
- Install link in the README.

### Fixed
- Case timers no longer read the ZRains panel as a case card.
- Countdowns with days plus a clock time are read in full.
- `OPEN` is only clicked in the window for the case being opened.
- Auto Claim leaves the Daily, Weekly and Monthly rows to Auto Cases.
- The timer panel redraws every second.
- The first visit to Cases waits for the site to load and retries sooner.
