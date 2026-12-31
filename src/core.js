(function () {
  'use strict';

  const gm = window.ZRainsGM || {};

  function readStore(key, fallback) {
    if (typeof gm.GM_getValue === 'function') {
      return gm.GM_getValue(key, fallback);
    }
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeStore(key, value) {
    if (typeof gm.GM_setValue === 'function') {
      gm.GM_setValue(key, value);
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore storage write errors
    }
  }

  const STORAGE_KEY = 'zrains_v2_state';
  const saved = readStore(STORAGE_KEY, {});

  const core = {
    version: '0.2.2-mod',
    modules: new Map(),
    timerId: null,
    observer: null,
    state: {
      enabled: Boolean(saved.enabled),
      minimized: Boolean(saved.minimized),
      intervalSec: Math.max(5, Number(saved.intervalSec) || 15),
      moduleEnabled: saved.moduleEnabled || {},
      logs: [],
    },

    persist() {
      writeStore(STORAGE_KEY, {
        enabled: this.state.enabled,
        minimized: this.state.minimized,
        intervalSec: this.state.intervalSec,
        moduleEnabled: this.state.moduleEnabled,
      });
    },

    log(moduleName, message) {
      const time = new Date().toLocaleTimeString();
      const line = `[${time}] [${moduleName}] ${message}`;
      this.state.logs = [line, ...this.state.logs].slice(0, 40);
      this.renderLogs();
    },

    notify(title, text, timeout = 4000) {
      if (typeof gm.GM_notification === 'function') {
        gm.GM_notification({ title, text, timeout });
      }
    },

    jitter(minMs = 250, maxMs = 850) {
      const ms = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
      return new Promise((resolve) => setTimeout(resolve, ms));
    },

    registerModule(mod) {
      if (!mod || !mod.id) return;
      if (typeof this.state.moduleEnabled[mod.id] !== 'boolean') {
        this.state.moduleEnabled[mod.id] = mod.defaultEnabled !== false;
      }
      this.modules.set(mod.id, mod);
    },

    isModuleEnabled(id) {
      return Boolean(this.state.moduleEnabled[id]);
    },

    setModuleEnabled(id, value) {
      this.state.moduleEnabled[id] = Boolean(value);
      this.persist();
    },

    async runTick() {
      if (!this.state.enabled) return;
      for (const [id, mod] of this.modules.entries()) {
        if (!this.isModuleEnabled(id) || typeof mod.onTick !== 'function') continue;
        try {
          await mod.onTick(this);
        } catch (err) {
          this.log(mod.label || id, `Error: ${err.message}`);
        }
      }
    },

    startLoop() {
      this.stopLoop();
      this.runTick();
      this.timerId = setInterval(() => this.runTick(), this.state.intervalSec * 1000);
    },

    stopLoop() {
      if (this.timerId) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
    },

    renderLogs() {
      const el = document.getElementById('zrains-log');
      if (el) {
        el.textContent =
          this.state.logs.join('\n') || 'Ready. Reload page after GitHub edits to apply changes.';
      }
    },

    buildUI() {
      if (!document.body || document.getElementById('zrains-ui')) return;

      const moduleTogglesHtml = Array.from(this.modules.values())
        .map((mod) => {
          const checked = this.isModuleEnabled(mod.id) ? 'checked' : '';
          return `
            <label style="display:flex;align-items:center;gap:5px;cursor:pointer;">
              <input type="checkbox" data-mod-toggle="${mod.id}" ${checked}>
              <span>${mod.label || mod.id}</span>
            </label>
          `;
        })
        .join('');

      const bustCache = readStore('zrains_bust_cache', true);

      const box = document.createElement('div');
      box.id = 'zrains-ui';
      box.innerHTML = `
        <style>
          #zrains-ui {
            position: fixed;
            bottom: 18px;
            left: 18px;
            width: 300px;
            z-index: 2147483647;
            background: #131722;
            color: #f1f5f9;
            border: 1px solid #2a3348;
            border-radius: 10px;
            box-shadow: 0 12px 32px rgba(0,0,0,0.55);
            font-family: system-ui, -apple-system, sans-serif;
            font-size: 12px;
            padding: 12px;
            box-sizing: border-box;
          }
          #zrains-ui * {
            box-sizing: border-box;
          }
          #zrains-ui .zr-top {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-weight: 700;
            font-size: 13px;
            user-select: none;
          }
          #zrains-ui .zr-top-right {
            display: flex;
            align-items: center;
            gap: 6px;
          }
          #zrains-ui .zr-min-btn {
            background: #1e2636;
            color: #e2e8f0;
            border: 1px solid #2e3a52;
            border-radius: 5px;
            width: 24px;
            height: 24px;
            line-height: 1;
            cursor: pointer;
            font-weight: 700;
          }
          #zrains-ui .zr-body {
            margin-top: 10px;
            display: ${this.state.minimized ? 'none' : 'block'};
          }
          #zrains-ui .zr-master {
            width: 100%;
            padding: 8px;
            border: 0;
            border-radius: 6px;
            font-weight: 700;
            cursor: pointer;
            margin-bottom: 10px;
            background: ${this.state.enabled ? '#16a34a' : '#334155'};
            color: #fff;
          }
          #zrains-ui .zr-mods {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 6px;
            margin-bottom: 10px;
          }
          #zrains-ui .zr-footer-opts {
            display: flex;
            justify-content: space-between;
            align-items: center;
            color: #cbd5e1;
            margin-bottom: 8px;
          }
          #zrains-ui pre {
            background: #090c12;
            border: 1px solid #1e2636;
            border-radius: 6px;
            padding: 7px;
            margin: 0;
            max-height: 115px;
            overflow-y: auto;
            white-space: pre-wrap;
            color: #94a3b8;
            font-size: 11px;
          }
        </style>
        <div class="zr-top">
          <span>ZRains Modular</span>
          <div class="zr-top-right">
            <span style="color:#64748b;font-weight:500;">${this.version}</span>
            <button class="zr-min-btn" id="zrains-min" title="Minimize / Expand">
              ${this.state.minimized ? '+' : '−'}
            </button>
          </div>
        </div>
        <div class="zr-body" id="zrains-body">
          <button class="zr-master" id="zrains-toggle">
            ${this.state.enabled ? 'RUNNING (Click to Stop)' : 'STOPPED (Click to Start)'}
          </button>
          <div class="zr-mods">${moduleTogglesHtml}</div>
          <div id="zrains-cases-slot"></div>
          <div class="zr-footer-opts">
            <label title="Always fetch latest files from GitHub on reload">
              <input type="checkbox" id="zrains-bust" ${bustCache ? 'checked' : ''}> Live GitHub Sync
            </label>
            <label>
              Every <input type="number" id="zrains-interval" min="5" max="300" value="${this.state.intervalSec}" style="width:46px;background:#090c12;color:#fff;border:1px solid #2a3348;border-radius:4px;padding:2px 4px;">s
            </label>
          </div>
          <pre id="zrains-log"></pre>
        </div>
      `;

      document.body.appendChild(box);

      document.getElementById('zrains-min').addEventListener('click', (e) => {
        this.state.minimized = !this.state.minimized;
        this.persist();
        const bodyEl = document.getElementById('zrains-body');
        if (bodyEl) {
          bodyEl.style.display = this.state.minimized ? 'none' : 'block';
        }
        e.target.textContent = this.state.minimized ? '+' : '−';
      });

      document.getElementById('zrains-toggle').addEventListener('click', (e) => {
        this.state.enabled = !this.state.enabled;
        this.persist();
        e.target.textContent = this.state.enabled
          ? 'RUNNING (Click to Stop)'
          : 'STOPPED (Click to Start)';
        e.target.style.background = this.state.enabled ? '#16a34a' : '#334155';
        this.log('Core', this.state.enabled ? 'Started' : 'Stopped');
        if (this.state.enabled) this.startLoop();
        else this.stopLoop();
      });

      box.querySelectorAll('[data-mod-toggle]').forEach((input) => {
        input.addEventListener('change', (e) => {
          const modId = e.target.getAttribute('data-mod-toggle');
          this.setModuleEnabled(modId, e.target.checked);
          this.log('Core', `${modId} ${e.target.checked ? 'enabled' : 'disabled'}`);
        });
      });

      document.getElementById('zrains-bust').addEventListener('change', (e) => {
        writeStore('zrains_bust_cache', e.target.checked);
      });

      document.getElementById('zrains-interval').addEventListener('change', (e) => {
        this.state.intervalSec = Math.max(5, Number(e.target.value) || 15);
        this.persist();
        if (this.state.enabled) this.startLoop();
      });

      this.renderLogs();
    },

    init() {
      const ensureUI = () => {
        if (document.body && !document.getElementById('zrains-ui')) {
          this.buildUI();
        }
      };

      // Reliable auto-mount for SPAs like rain.gg
      ensureUI();
      if (!document.getElementById('zrains-ui')) {
        let attempts = 0;
        const retry = () => {
          ensureUI();
          if (!document.getElementById('zrains-ui') && attempts++ < 60) {
            requestAnimationFrame(retry);
          }
        };
        requestAnimationFrame(retry);
      }

      if (this.observer) this.observer.disconnect();
      this.observer = new MutationObserver(ensureUI);
      this.observer.observe(document.documentElement, { childList: true, subtree: true });

      this.log('Core', `Loaded ${this.modules.size} modules.`);
      if (this.state.enabled) this.startLoop();
    },
  };

  window.ZRains = core;
})();
