(function () {
  let lastSeen = 0;

  window.ZRains.registerModule({
    id: 'rains',
    label: 'Rain Watch',
    defaultEnabled: true,
    fast: true,

    async onTick(zr) {
      const joinBtn = Array.from(document.querySelectorAll('button')).find((btn) => {
        const text = (btn.textContent || '').toLowerCase();
        return text.includes('join') && text.includes('rain') && !btn.disabled && btn.offsetParent !== null;
      });
      if (!joinBtn) return;

      // One alert per rain: only if the button has been gone for a minute
      const isNew = Date.now() - lastSeen > 60000;
      lastSeen = Date.now();
      if (isNew) {
        zr.log('Rains', 'Active rain join button detected');
        zr.notify('ZRains', 'Rain is active on rain.gg!', 4000);
      }
    },
  });
})();
