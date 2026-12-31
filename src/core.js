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
    version: '0.6.0',
    modules: new Map(),
    timerId: null,
    observer: null,
    state: {
      enabled: Boolean(saved.enabled),
      open: Boolean(saved.open),
      compact: Boolean(saved.compact),
      checkSec: Math.max(1, Number(saved.checkSec) || 1),
      moduleEnabled: saved.moduleEnabled || {},
      starPos: saved.starPos || { left: 24, top: 140 },
      logs: [],
    },

    persist() {
      writeStore(STORAGE_KEY, {
        enabled: this.state.enabled,
        open: this.state.open,
        compact: this.state.compact,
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

    setCompact(isCompact) {
      this.state.compact = Boolean(isCompact);
      if (this.state.compact) this.state.open = false;
      this.persist();

      const panel = document.getElementById('zrains-ui');
      if (panel && this.state.compact) panel.style.display = 'none';

      const bar = document.getElementById('zrains-compact');
      if (bar) {
        bar.style.opacity = this.state.compact ? '1' : '0';
        bar.style.transform = this.state.compact ? 'translateX(0) scaleX(1)' : 'translateX(-8px) scaleX(.94)';
        bar.style.pointerEvents = this.state.compact ? 'auto' : 'none';
        bar.setAttribute('aria-hidden', String(!this.state.compact));
      }
      if (panel) panel.style.display = this.state.open ? 'block' : 'none';
    },

    setOpen(isOpen) {
      this.state.open = Boolean(isOpen);
      this.state.compact = !this.state.open;
      this.persist();

      const panel = document.getElementById('zrains-ui');
      const bar = document.getElementById('zrains-compact');
      if (bar) {
        bar.style.opacity = this.state.compact ? '1' : '0';
        bar.style.transform = this.state.compact ? 'translateX(0) scaleX(1)' : 'translateX(-8px) scaleX(.94)';
        bar.style.pointerEvents = this.state.compact ? 'auto' : 'none';
      }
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
        starBtn.innerHTML = '<svg class="zr-mark" viewBox="0 0 64 64" aria-hidden="true"><path d="M38.1 4.8 13.8 34.2h15.1l-2.2 24.9 24.1-31.2H36.1l2-23.1Z" fill="currentColor"/><path d="m9.2 14.8 9.9-9.3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" opacity=".55"/></svg>';
        starBtn.style.cssText = `
          position: fixed;
          left: ${clampedLeft}px;
          top: ${clampedTop}px;
          width: 44px;
          height: 44px;
          padding: 5px;
          border: 1px solid rgba(232,184,75,.42);
          border-radius: 50%;
          background: rgba(8,9,12,.92);
          color: #ffc629;
          box-shadow: 0 4px 18px rgba(0,0,0,.38), 0 0 16px rgba(232,184,75,.10);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: grab;
          z-index: 2147483647;
          filter: drop-shadow(0 2px 8px rgba(0,0,0,.24));
          transition: color .2s ease, filter .2s ease, transform .2s ease;
          user-select: none;
          touch-action: none;
        `;

        let dragging = false;
        let moved = false;
        let offsetX = 0;
        let offsetY = 0;

        starBtn.addEventListener('mouseenter', () => { starBtn.style.filter = 'drop-shadow(0 0 9px rgba(232,184,75,.38))'; });
        starBtn.addEventListener('mouseleave', () => { starBtn.style.filter = 'drop-shadow(0 2px 8px rgba(0,0,0,.24))'; });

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
          const compactBar = document.getElementById('zrains-compact');
          if (compactBar) {
            compactBar.style.left = `${Math.round(nextLeft + starBtn.offsetWidth + 9)}px`;
            compactBar.style.top = `${Math.round(nextTop - 4)}px`;
          }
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
            this.setCompact(!this.state.compact);
          }
        });

        document.body.appendChild(starBtn);
      }

      if (!document.getElementById('zrains-compact')) {
        const bar = document.createElement('button');
        bar.id = 'zrains-compact';
        bar.type = 'button';
        bar.setAttribute('aria-label', 'Open ZRains controls');
        bar.innerHTML = `<span class="zr-compact-mark"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M38.1 4.8 13.8 34.2h15.1l-2.2 24.9 24.1-31.2H36.1l2-23.1Z" fill="currentColor"/><path d="m9.2 14.8 9.9-9.3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" opacity=".55"/></svg></span><span class="zr-compact-name">ZRains</span><span class="zr-compact-divider"></span><span class="zr-compact-timer" id="zrains-pill-timer">--:--:--</span><span class="zr-compact-divider"></span><span class="zr-compact-case" id="zrains-pill-case">Syncing cases</span><span class="zr-compact-indicator" id="zrains-pill-indicator"></span>`;
        bar.style.cssText = 'position:fixed;z-index:2147483646;display:flex;align-items:center;gap:11px;height:42px;padding:0 14px 0 9px;border:1px solid rgba(255,255,255,.12);border-radius:13px;background:rgba(17,19,24,.94);color:#e8e9eb;box-shadow:0 8px 26px rgba(0,0,0,.28);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);font:500 12px/1 system-ui,-apple-system,sans-serif;letter-spacing:.01em;cursor:pointer;white-space:nowrap;transform-origin:left center;transition:opacity .22s ease,transform .28s cubic-bezier(.2,.8,.2,1),border-color .2s ease;opacity:0;pointer-events:none;';
        const style = document.createElement('style');
        style.textContent = '#zrains-compact{height:56px!important;min-width:330px;padding:0 16px 0 10px!important;gap:13px!important;border-radius:999px!important;background:rgba(8,9,12,.94)!important;border-color:rgba(232,184,75,.34)!important;box-shadow:0 8px 30px rgba(0,0,0,.42),0 0 22px rgba(232,184,75,.08)!important}#zrains-compact .zr-compact-mark{width:44px;height:44px;flex:0 0 44px;display:grid;place-items:center;color:#ffc629;border:1px solid rgba(232,184,75,.36);border-radius:50%;background:rgba(0,0,0,.62);box-shadow:inset 0 0 12px rgba(232,184,75,.05)}#zrains-compact svg{width:34px;height:34px;filter:drop-shadow(0 0 5px rgba(255,198,41,.24))}#zrains-compact .zr-compact-name{font-weight:700;font-size:14px;letter-spacing:-.03em;color:#f5f5f5}#zrains-compact .zr-compact-divider{width:1px;height:24px;background:rgba(255,255,255,.16);margin:0 1px}#zrains-compact .zr-compact-timer{font:700 16px/1 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:-.03em;color:#ffc629;font-variant-numeric:tabular-nums}#zrains-compact .zr-compact-case{font-size:13px;font-weight:550;color:#e7e8eb;min-width:65px}#zrains-compact .zr-compact-indicator{width:15px;height:15px;flex:0 0 15px;border-radius:50%;background:#18d69a;box-shadow:0 0 0 8px rgba(24,214,154,.055),0 0 12px rgba(24,214,154,.24)}#zrains-compact[data-ready=true] .zr-compact-timer{color:#18d69a}#zrains-compact:hover{border-color:rgba(255,198,41,.72)!important;box-shadow:0 8px 32px rgba(0,0,0,.48),0 0 26px rgba(255,198,41,.16)!important}#zrains-compact:focus-visible{outline:2px solid #ffc629;outline-offset:4px}';
        document.head.appendChild(style);
        document.body.appendChild(bar);
        bar.addEventListener('click', () => this.setOpen(true));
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
              background: rgba(17,19,24,.97);
              color: #eceef1;
              border: 1px solid rgba(255,255,255,.11);
              border-radius: 14px;
              box-shadow: 0 18px 48px rgba(0,0,0,.42), 0 2px 8px rgba(0,0,0,.18);
              backdrop-filter: blur(18px);
              -webkit-backdrop-filter: blur(18px);
              font-family: Inter, ui-sans-serif, system-ui, -apple-system, sans-serif;
              font-size: 12px;
              padding: 14px;
              box-sizing: border-box;
            }
            #zrains-ui * {
              box-sizing: border-box;
            }
            @keyframes zrains-panel-in {
              from { opacity: 0; transform: translateY(7px) scale(.985); }
              to { opacity: 1; transform: translateY(0) scale(1); }
            }
            #zrains-ui[style*="display: block"] {
              animation: zrains-panel-in .22s cubic-bezier(.2,.8,.2,1) both;
              transform-origin: top left;
            }
            @media (prefers-reduced-motion: reduce) {
              #zrains-ui, #zrains-compact, #zrains-star-btn { animation: none !important; transition: none !important; }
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
              border-radius: 7px;
              width: 26px;
              height: 26px;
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
              background: ${this.state.enabled ? '#b98a2e' : '#30343c'};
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
            <span style="display:flex;align-items:center;gap:8px;letter-spacing:-.02em;"><svg viewBox="0 0 32 32" style="width:20px;height:20px;color:#e8b84b;" aria-hidden="true"><path d="M18.8 2.8 7.1 17.1h7.2l-1.1 12.1 11.7-15.1h-7.1l1-11.3Z" fill="currentColor"/></svg>ZRains</span>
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
          e.target.style.background = this.state.enabled ? '#b98a2e' : '#30343c';
          const compactStatus = document.querySelector('#zrains-compact .zr-compact-status b');
          if (compactStatus) compactStatus.textContent = this.state.enabled ? 'Running' : 'Ready';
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

      const bar = document.getElementById('zrains-compact');
      if (bar) {
        const mark = document.getElementById('zrains-star-btn');
        if (mark) {
          const rect = mark.getBoundingClientRect();
          bar.style.left = `${Math.round(rect.right + 9)}px`;
          bar.style.top = `${Math.round(rect.top - 4)}px`;
        }
        bar.style.opacity = this.state.compact ? '1' : '0';
        bar.style.transform = this.state.compact ? 'translateX(0) scaleX(1)' : 'translateX(-8px) scaleX(.94)';
        bar.style.pointerEvents = this.state.compact ? 'auto' : 'none';
      }
    },

    init() {
      const ensureUI = () => {
        if (
          document.body &&
          (!document.getElementById('zrains-star-btn') || !document.getElementById('zrains-ui') || !document.getElementById('zrains-compact'))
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
