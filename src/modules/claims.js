(function () {
  // One entry per claim row, so a re-drawn button is not treated as a new one
  const tried = new Map();
  const WAITS = [15000, 60000, 300000]; // a button that stays put is retried less and less

  window.ZRains.registerModule({
    id: 'claims',
    label: 'Auto Claim',
    defaultEnabled: true,
    fast: true,

    async onTick(zr) {
      const now = Date.now();
      const due = [];
      for (const btn of document.querySelectorAll('button')) {
        if (btn.disabled || (btn.textContent || '').trim().toUpperCase() !== 'CLAIM' || btn.offsetParent === null) continue;

        // Leave tier cases to the Cases module: check only this button's own row
        let row = btn.parentElement;
        while (row && (row.innerText || '').trim().toUpperCase() === 'CLAIM') row = row.parentElement;
        const text = row?.innerText || '';
        if (/\b(daily|weekly|monthly) case\b/i.test(text)) continue;

        const key = text.replace(/[\d.,:]+/g, '').replace(/\s+/g, ' ').slice(0, 200);
        const entry = tried.get(key) || { count: 0, next: 0 };
        entry.seen = now;
        tried.set(key, entry);
        if (now >= entry.next) due.push({ btn, entry });
      }
      // Forget rows that have been gone for a while
      for (const [key, entry] of tried) if (now - entry.seen > 30000) tried.delete(key);

      for (const { btn, entry } of due) {
        await zr.jitter(200, 500);
        if (!zr.state.enabled || !btn.isConnected || btn.disabled) continue;
        entry.next = Date.now() + WAITS[Math.min(entry.count++, WAITS.length - 1)];
        btn.click();
        zr.log('Claims', entry.count === 1 ? 'Clicked CLAIM button' : 'CLAIM button still there, clicked again');
      }
    },
  });
})();
