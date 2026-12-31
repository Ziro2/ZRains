// ==UserScript==
// @name         ZRains (Modular Loader)
// @namespace    https://github.com/Ziro2/ZRains
// @version      0.2.0
// @description  Modular loader for ZRains on rain.gg — reload page to pull GitHub updates
// @author       Ziro2
// @match        https://rain.gg/*
// @match        https://*.rain.gg/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_notification
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// @updateURL    https://raw.githubusercontent.com/Ziro2/ZRains/main/zrains.user.js
// @downloadURL  https://raw.githubusercontent.com/Ziro2/ZRains/main/zrains.user.js
// ==/UserScript==

(function () {
  'use strict';

  const BASE_URL = 'https://raw.githubusercontent.com/Ziro2/ZRains/main/src';
  const SCRIPTS = [
    'core.js',
    'modules/claims.js',
    'modules/cases.js',
    'modules/rains.js',
  ];

  function fetchText(url) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url,
        onload: (res) => {
          if (res.status >= 200 && res.status < 300) {
            resolve(res.responseText);
          } else {
            reject(new Error(`HTTP ${res.status} for ${url}`));
          }
        },
        onerror: () => reject(new Error(`Network error fetching ${url}`)),
      });
    });
  }

  function evalCode(code, label) {
    // Scoped execution with sourceURL for clean DevTools stack traces
    const fn = new Function(`${code}\n//# sourceURL=zrains://${label}`);
    fn();
  }

  async function boot() {
    const bustCache = GM_getValue('zrains_bust_cache', true);
    const suffix = bustCache ? `?t=${Date.now()}` : '';

    try {
      for (const file of SCRIPTS) {
        const code = await fetchText(`${BASE_URL}/${file}${suffix}`);
        evalCode(code, file);
      }

      if (window.ZRains && typeof window.ZRains.init === 'function') {
        window.ZRains.init();
      }
    } catch (err) {
      console.error('[ZRains Loader]', err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
