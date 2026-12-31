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
    version: '0.5.0',
    modules: new Map(),
    timerId: null,
    observer: null,
    state: {
      enabled: Boolean(saved.enabled),
      open: Boolean(saved.open),
      checkSec: Math.max(1, Number(saved.checkSec) || 1),
      moduleEnabled: saved.moduleEnabled || {},
      starPos: saved.starPos || { left: 24, top: 140 },
      logs: [],
    },

    persist() {
      writeStore(STORAGE_KEY, {
        enabled: this.state.enabled,
        open: this.state.open,
        checkSec: this.state.checkSec,
        moduleEnabled: this.state.moduleEnabled,
        starPos: this.state.starPos,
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

    running: new Set(),

    // Modules run side by side, so a slow one (opening a case) never delays the others
    runTick() {
      if (!this.state.enabled) return;
      for (const [id, mod] of this.modules.entries()) {
        if (!this.isModuleEnabled(id) || typeof mod.onTick !== 'function') continue;
        if (this.running.has(id)) continue;
        this.running.add(id);
        Promise.resolve()
          .then(() => mod.onTick(this))
          .catch((err) => this.log(mod.label || id, `Error: ${err.message}`))
          .finally(() => this.running.delete(id));
      }
    },

    startLoop() {
      this.stopLoop();
      this.runTick();
      this.timerId = setInterval(() => this.runTick(), this.state.checkSec * 1000);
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

    positionPanelNearStar() {
      const star = document.getElementById('zrains-star-btn');
      const panel = document.getElementById('zrains-ui');
      if (!star || !panel) return;

      const sRect = star.getBoundingClientRect();
      const panelW = 300;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      let left = sRect.right + 10;
      if (left + panelW > vw - 12) {
        left = Math.max(12, sRect.left - panelW - 10);
      }

      let top = sRect.top;
      if (top + 260 > vh - 12) {
        top = Math.max(12, vh - 280);
      }

      panel.style.left = `${Math.round(left)}px`;
      panel.style.top = `${Math.round(top)}px`;
    },

    setOpen(isOpen) {
      this.state.open = Boolean(isOpen);
      this.persist();
      const panel = document.getElementById('zrains-ui');
      if (panel) {
        panel.style.display = this.state.open ? 'block' : 'none';
        if (this.state.open) {
          this.positionPanelNearStar();
          this.renderLogs();
        }
      }
    },

    buildUI() {
      if (!document.body) return;

      const bustCache = readStore('zrains_bust_cache', true);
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

      if (!document.getElementById('zrains-star-btn')) {
        const clampedLeft = Math.min(
          Math.max(8, Number(this.state.starPos?.left) || 24),
          Math.max(8, window.innerWidth - 48)
        );
        const clampedTop = Math.min(
          Math.max(8, Number(this.state.starPos?.top) || 140),
          Math.max(8, window.innerHeight - 48)
        );

        const starBtn = document.createElement('button');
        starBtn.id = 'zrains-star-btn';
        starBtn.type = 'button';
        starBtn.title = 'ZRains (Drag to move, Click to open/close)';
        starBtn.innerHTML = '✦';
        starBtn.style.cssText = `
          position: fixed;
          left: ${clampedLeft}px;
          top: ${clampedTop}px;
          width: 38px;
          height: 38px;
          border-radius: 999px;
          border: 1px solid #38bdf8;
          background: #101622;
          color: #38bdf8;
          font-size: 18px;
          line-height: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: grab;
          z-index: 2147483647;
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.55);
          user-select: none;
          touch-action: none;
        `;

        let dragging = false;
        let moved = false;
        let offsetX = 0;
        let offsetY = 0;

        starBtn.addEventListener('pointerdown', (e) => {
          if (e.button !== 0) return;
          dragging = true;
          moved = false;
          const rect = starBtn.getBoundingClientRect();
          offsetX = e.clientX - rect.left;
          offsetY = e.clientY - rect.top;
          starBtn.style.cursor = 'grabbing';
          starBtn.setPointerCapture(e.pointerId);
        });

        starBtn.addEventListener('pointermove', (e) => {
          if (!dragging) return;
          const nextLeft = Math.min(
            Math.max(6, e.clientX - offsetX),
            Math.max(6, window.innerWidth - starBtn.offsetWidth - 6)
          );
          const nextTop = Math.min(
            Math.max(6, e.clientY - offsetY),
            Math.max(6, window.innerHeight - starBtn.offsetHeight - 6)
          );
          if (
            Math.abs(nextLeft - parseFloat(starBtn.style.left)) > 3 ||
            Math.abs(nextTop - parseFloat(starBtn.style.top)) > 3
          ) {
            moved = true;
          }
          starBtn.style.left = `${Math.round(nextLeft)}px`;
          starBtn.style.top = `${Math.round(nextTop)}px`;
          if (this.state.open) {
            this.positionPanelNearStar();
          }
        });

        starBtn.addEventListener('pointerup', (e) => {
          if (!dragging) return;
          dragging = false;
          starBtn.style.cursor = 'grab';
          if (starBtn.hasPointerCapture(e.pointerId)) {
            starBtn.releasePointerCapture(e.pointerId);
          }

          if (moved) {
            this.state.starPos = {
              left: parseInt(starBtn.style.left, 10) || 24,
              top: parseInt(starBtn.style.top, 10) || 140,
            };
            this.persist();
          } else {
            this.setOpen(!this.state.open);
          }
        });

        document.body.appendChild(starBtn);
      }

      if (!document.getElementById('zrains-ui')) {
        const panel = document.createElement('div');
        panel.id = 'zrains-ui';
        panel.style.display = this.state.open ? 'block' : 'none';
        panel.innerHTML = `
          <style>
            #zrains-ui {
              position: fixed;
              width: 300px;
              z-index: 2147483646;
              background: #131722;
              color: #f1f5f9;
              border: 1px solid #2a3348;
              border-radius: 10px;
              box-shadow: 0 12px 32px rgba(0,0,0,0.65);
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
              margin-bottom: 10px;
            }
            #zrains-ui .zr-top-right {
              display: flex;
              align-items: center;
              gap: 6px;
            }
            #zrains-ui .zr-close-btn {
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
            <span>✦ ZRains</span>
            <div class="zr-top-right">
              <span style="color:#64748b;font-weight:500;">${this.version}</span>
              <button class="zr-close-btn" id="zrains-close" type="button" title="Close panel">×</button>
            </div>
          </div>
          <button class="zr-master" id="zrains-toggle" type="button">
            ${this.state.enabled ? 'RUNNING (Click to Stop)' : 'STOPPED (Click to Start)'}
          </button>
          <div class="zr-mods">${moduleTogglesHtml}</div>
          <div id="zrains-cases-slot"></div>
          <div class="zr-footer-opts">
            <label title="Always fetch latest files from GitHub on reload">
              <input type="checkbox" id="zrains-bust" ${bustCache ? 'checked' : ''}> Live GitHub Sync
            </label>
            <label>
              Every <input type="number" id="zrains-interval" min="1" max="300" value="${this.state.checkSec}" style="width:46px;background:#090c12;color:#fff;border:1px solid #2a3348;border-radius:4px;padding:2px 4px;">s
            </label>
          </div>
          <pre id="zrains-log"></pre>
        `;

        document.body.appendChild(panel);
        if (this.state.open) {
          this.positionPanelNearStar();
        }

        document.getElementById('zrains-close').addEventListener('click', () => {
          this.setOpen(false);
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

        panel.querySelectorAll('[data-mod-toggle]').forEach((input) => {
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
          this.state.checkSec = Math.max(1, Number(e.target.value) || 1);
          this.persist();
          if (this.state.enabled) this.startLoop();
        });

        this.renderLogs();
      }
    },

    init() {
      const ensureUI = () => {
        if (
          document.body &&
          (!document.getElementById('zrains-star-btn') || !document.getElementById('zrains-ui'))
        ) {
          this.buildUI();
        }
      };

      ensureUI();
      if (!document.getElementById('zrains-star-btn')) {
        let attempts = 0;
        const retry = () => {
          ensureUI();
          if (!document.getElementById('zrains-star-btn') && attempts++ < 80) {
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
