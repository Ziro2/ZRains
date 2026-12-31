(function () {
  window.ZRains.registerModule({
    id: 'cases',
    label: 'Auto Cases',
    defaultEnabled: true,

    async onTick(zr) {
      // TODO: Refine with exact selectors/state from DevTools for VIEW / OPEN on Daily/Weekly/Monthly cases
      const openBtn = Array.from(document.querySelectorAll('button')).find((btn) => {
        const label = (btn.innerText || '').trim().toUpperCase();
        return label === 'OPEN' && !btn.disabled && btn.offsetParent !== null;
      });

      if (openBtn) {
        await zr.jitter(300, 800);
        openBtn.click();
        zr.log('Cases', 'Clicked OPEN on case');
      }
    },
  });
})();
