# Changelog

Changes in `src/` load on page reload (with Live GitHub Sync on). Changes to `zrains.user.js` need a higher `@version` to reach installed copies.

## 2026-12-31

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
