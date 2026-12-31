(function () {
  const clickedAt = new WeakMap(); // don't hit the same button again for 15s

  window.ZRains.registerModule({
    id: 'claims',
    label: 'Auto Claim',
    defaultEnabled: true,

    async onTick(zr) {
      const claimButtons = Array.from(document.querySelectorAll('button')).filter((btn) => {
        const label = (btn.innerText || '').trim().toUpperCase();
        if (label !== 'CLAIM' || btn.disabled || btn.offsetParent === null) return false;
        if (Date.now() - (clickedAt.get(btn) || 0) < 15000) return false;

        // Leave tier cases to the Cases module: check only this button's own row
        let row = btn.parentElement;
        while (row && (row.innerText || '').trim().toUpperCase() === 'CLAIM') row = row.parentElement;
        if (row && /\b(daily|weekly|monthly) case\b/i.test(row.innerText || '')) return false;
        return true;
      });

      for (const btn of claimButtons) {
        await zr.jitter(250, 750);
        clickedAt.set(btn, Date.now());
        btn.click();
        zr.log('Claims', 'Clicked CLAIM button');
      }
    },
  });
})();
