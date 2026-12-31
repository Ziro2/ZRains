// ==UserScript==
// @name         ZRains (Modular Loader)
// @namespace    https://github.com/Ziro2/ZRains
// @version      0.5.0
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

  // Expose Violentmonkey APIs so dynamically evaluated modules can access them
  window.ZRainsGM = {
    GM_getValue: typeof GM_getValue === 'function' ? GM_getValue : undefined,
    GM_setValue: typeof GM_setValue === 'function' ? GM_setValue : undefined,
    GM_notification: typeof GM_notification === 'function' ? GM_notification : undefined,
  };

  function readCacheFlag() {
    if (typeof GM_getValue === 'function') {
      return Boolean(GM_getValue('zrains_bust_cache', true));
    }
    try {
      const raw = localStorage.getItem('zrains_bust_cache');
      return raw === null ? true : Boolean(JSON.parse(raw));
    } catch {
      return true;
    }
  }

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
    const fn = new Function('window', `${code}\n//# sourceURL=zrains://${label}`);
    fn(window);
  }

  async function boot() {
    const bustCache = readCacheFlag();
    const suffix = bustCache ? `?t=${Date.now()}` : '';

    try {
      // Download all files at once, then run them in order
      const codes = await Promise.all(SCRIPTS.map((file) => fetchText(`${BASE_URL}/${file}${suffix}`)));
      codes.forEach((code, i) => evalCode(code, SCRIPTS[i]));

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
