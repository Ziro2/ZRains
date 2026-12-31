(function () {
  let busy = false;
  let lastActionAt = 0;
  const COOLDOWN_MS = 2500;

  function isVisible(el) {
    if (!el) return false;
    const style = window.getComputedStyle(el);
    return (
      style.display !== 'none' &&
      style.visibility !== 'hidden' &&
      el.offsetParent !== null
    );
  }

  function findClickableByText(patterns, root = document) {
    const candidates = Array.from(
      root.querySelectorAll('button, a, [role="button"]')
    );
    return candidates.find((el) => {
      if (el.disabled || !isVisible(el)) return false;
      const text = (el.innerText || el.textContent || '').trim().toUpperCase();
      return patterns.some((p) =>
        p instanceof RegExp ? p.test(text) : text === p
      );
    });
  }

  function findReadyCaseButtons() {
    // Match Daily / Weekly / Monthly reward case cards that have an active VIEW or OPEN button
    const targets = ['DAILY', 'WEEKLY', 'MONTHLY'];
    const found = [];

    const cards = Array.from(document.querySelectorAll('div, section, article'));
    for (const card of cards) {
      if (!isVisible(card)) continue;
      // Keep card scope tight so we don't match the whole page container
      if (card.children.length > 12) continue;

      const text = (card.innerText || '').toUpperCase();
      const matchedTier = targets.find((t) => text.includes(t));
      if (!matchedTier) continue;

      // Skip cards showing a live HH:MM:SS or "d h m" countdown timer
      const hasCountdown = /\b\d{1,2}:\d{2}(:\d{2})?\b/.test(text);
      if (hasCountdown) continue;

      const btn = findClickableByText([/^VIEW$/, /^OPEN$/, /^CLAIM$/], card);
      if (btn && !found.some((f) => f.btn === btn)) {
        found.push({ tier: matchedTier, btn });
      }
    }

    return found;
  }

  window.ZRains.registerModule({
    id: 'cases',
    label: 'Auto Cases',
    defaultEnabled: true,

    async onTick(zr) {
      if (busy) return;
      if (Date.now() - lastActionAt < COOLDOWN_MS) return;

      busy = true;
      try {
        // 1. If a case modal/page is already open with an active OPEN button, click it
        const openBtn = findClickableByText([/^OPEN$/, /^OPEN CASE$/]);
        if (openBtn) {
          await zr.jitter(300, 750);
          openBtn.click();
          lastActionAt = Date.now();
          zr.log('Cases', 'Clicked OPEN on reward case');
          return;
        }

        // 2. Scan for ready Daily / Weekly / Monthly case cards
        const readyCases = findReadyCaseButtons();
        if (readyCases.length > 0) {
          const target = readyCases[0];
          await zr.jitter(350, 850);
          target.btn.click();
          lastActionAt = Date.now();
          zr.log('Cases', `Opening ${target.tier} case`);
          return;
        }

        // 3. If not on the Rewards page/tab, click REWARDS in the sidebar
        const onRewards =
          window.location.pathname.toLowerCase().includes('reward') ||
          document.body.innerText.toUpperCase().includes('DAILY');

        if (!onRewards) {
          const rewardsNav = findClickableByText([/^REWARDS$/]);
          if (rewardsNav) {
            await zr.jitter(300, 700);
            rewardsNav.click();
            lastActionAt = Date.now();
            zr.log('Cases', 'Navigated to REWARDS');
          }
        }
      } finally {
        busy = false;
      }
    },
  });
})();
