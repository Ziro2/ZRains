(function () {
  let notifiedRecently = false;

  window.ZRains.registerModule({
    id: 'rains',
    label: 'Rain Watch',
    defaultEnabled: true,

    async onTick(zr) {
      const joinBtn = Array.from(document.querySelectorAll('button')).find((btn) => {
        const text = (btn.innerText || '').trim().toLowerCase();
        return text.includes('join') && text.includes('rain') && !btn.disabled && btn.offsetParent !== null;
      });

      if (joinBtn && !notifiedRecently) {
        notifiedRecently = true;
        zr.log('Rains', 'Active rain join button detected');
        if (typeof GM_notification === 'function') {
          GM_notification({
            title: 'ZRains',
            text: 'Rain is active on rain.gg!',
            timeout: 4000,
          });
        }
        setTimeout(() => {
          notifiedRecently = false;
        }, 30000);
      }
    },
  });
})();
