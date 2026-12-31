(function () {
  window.ZRains.registerModule({
    id: 'claims',
    label: 'Auto Claim',
    defaultEnabled: true,

    async onTick(zr) {
      const claimButtons = Array.from(document.querySelectorAll('button')).filter((btn) => {
        const label = (btn.innerText || '').trim().toUpperCase();
        return label === 'CLAIM' && !btn.disabled && btn.offsetParent !== null;
      });

      for (const btn of claimButtons) {
        await zr.jitter(250, 750);
        btn.click();
        zr.log('Claims', 'Clicked CLAIM button');
      }
    },
  });
})();
