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

  const ICON = 'data:image/png;base64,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';
  const STORAGE_KEY = 'zrains_v2_state';
  const saved = readStore(STORAGE_KEY, {});

  const core = {
    version: '0.7.0',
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
      const entry = `[${moduleName}] ${message}`;
      this.repeats = entry === this.lastEntry ? this.repeats + 1 : 1;
      const line = `[${time}] ${entry}${this.repeats > 1 ? ` (x${this.repeats})` : ''}`;
      this.state.logs = [line, ...this.state.logs.slice(this.repeats > 1 ? 1 : 0)].slice(0, 40);
      this.lastEntry = entry;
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
    isLeader: !navigator.locks, // only one open tab does the clicking
    lastInput: 0,

    // Modules run side by side, so a slow one (opening a case) never delays the others
    runTick(onlyFast) {
      if (!this.state.enabled || !this.isLeader) return;
      for (const [id, mod] of this.modules.entries()) {
        if (!this.isModuleEnabled(id) || typeof mod.onTick !== 'function') continue;
        if (onlyFast && !mod.fast) continue;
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

      // Fast modules also run as soon as the page changes, without waiting for the timer
      let queued = false;
      this.pageWatcher = new MutationObserver((changes) => {
        const ours = (n) => (n.nodeType === 1 ? n : n.parentElement)?.closest('#zrains-ui, #zrains-compact, #zrains-star-btn');
        if (queued || changes.every((c) => ours(c.target))) return;
        queued = true;
        setTimeout(() => { queued = false; this.runTick(true); }, 200);
      });
      this.pageWatcher.observe(document.body || document.documentElement, {
        childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['disabled', 'class'],
      });
    },

    stopLoop() {
      this.pageWatcher?.disconnect();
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

    // The panel grows out of the button, which sits in one of its corners.
    positionPanelNearStar() {
      const star = document.getElementById('zrains-star-btn');
      const panel = document.getElementById('zrains-ui');
      if (!star || !panel) return;

      const rect = star.getBoundingClientRect();
      const viewW = document.documentElement.clientWidth;
      const viewH = document.documentElement.clientHeight;
      panel.style.maxHeight = 'none';
      const flip = rect.left + panel.offsetWidth > viewW - 6 && rect.right - panel.offsetWidth >= 6;
      const roomDown = viewH - rect.top - 6;
      const roomUp = rect.bottom - 6;
      const up = panel.scrollHeight > roomDown && roomUp > roomDown;

      panel.dataset.side = flip ? 'left' : 'right';
      panel.dataset.up = String(up);
      panel.style.left = flip ? 'auto' : `${Math.round(rect.left)}px`;
      panel.style.right = flip ? `${Math.round(viewW - rect.right)}px` : 'auto';
      panel.style.top = up ? 'auto' : `${Math.round(rect.top)}px`;
      panel.style.bottom = up ? `${Math.round(viewH - rect.bottom)}px` : 'auto';
      panel.style.maxHeight = `${Math.round(up ? roomUp : roomDown)}px`;
    },

    // The pill grows out of the button: the button sits on top of one rounded end.
    syncLauncher() {
      const button = document.getElementById('zrains-star-btn');
      const bar = document.getElementById('zrains-compact');
      if (!button || !bar) return;

      const open = this.state.compact;
      const rect = button.getBoundingClientRect();
      const viewW = document.documentElement.clientWidth;
      // Near the right edge the pill grows to the left instead
      const flip = rect.left + bar.offsetWidth > viewW - 6 && rect.right - bar.offsetWidth >= 6;

      bar.dataset.side = flip ? 'left' : 'right';
      bar.style.left = flip ? 'auto' : `${Math.round(rect.left)}px`;
      bar.style.right = flip ? `${Math.round(viewW - rect.right)}px` : 'auto';
      bar.style.top = `${Math.round(rect.top)}px`;
      bar.dataset.open = String(open);
      bar.setAttribute('aria-hidden', String(!open));
      button.dataset.joined = String(open || this.state.open);
    },

    setCompact(isCompact) {
      this.state.compact = Boolean(isCompact);
      if (this.state.compact) this.state.open = false;
      this.persist();

      const panel = document.getElementById('zrains-ui');
      if (panel && this.state.compact) panel.style.display = 'none';

      this.syncLauncher();
      if (panel) panel.style.display = this.state.open ? 'flex' : 'none';
      this.syncLauncher();
    },

    setOpen(isOpen) {
      this.state.open = Boolean(isOpen);
      this.state.compact = !this.state.open;
      this.persist();

      const panel = document.getElementById('zrains-ui');
      this.syncLauncher();
      if (panel) {
        panel.style.display = this.state.open ? 'flex' : 'none';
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
          Math.max(8, window.innerWidth - 64)
        );
        const clampedTop = Math.min(
          Math.max(8, Number(this.state.starPos?.top) || 140),
          Math.max(8, window.innerHeight - 64)
        );

        const starBtn = document.createElement('button');
        starBtn.id = 'zrains-star-btn';
        starBtn.type = 'button';
        starBtn.title = 'ZRains (Drag to move, Click to open/close)';
        starBtn.innerHTML = `<img src="${ICON}" alt="" draggable="false" style="width:42px;height:42px;pointer-events:none;">`;
        starBtn.style.cssText = `
          position: fixed;
          left: ${clampedLeft}px;
          top: ${clampedTop}px;
          width: 56px;
          height: 56px;
          box-sizing: border-box;
          padding: 0;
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
          transition: filter .2s ease, background-color .2s ease, border-color .2s ease, box-shadow .2s ease;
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
          this.syncLauncher();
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
        bar.innerHTML = `<span class="zr-compact-name">ZRains</span><span class="zr-compact-divider"></span><span class="zr-compact-timer" id="zrains-pill-timer">--:--:--</span><span class="zr-compact-divider"></span><span class="zr-compact-case" id="zrains-pill-case">Syncing cases</span><span class="zr-compact-indicator" id="zrains-pill-indicator"></span>`;
        const style = document.createElement('style');
        style.textContent = '#zrains-star-btn[data-joined=true]{background:transparent!important;border-color:transparent!important;box-shadow:none!important}#zrains-compact{position:fixed;z-index:2147483646;box-sizing:border-box;display:flex;align-items:center;gap:13px;height:56px;margin:0;padding:0 20px 0 66px;border:1px solid rgba(232,184,75,.42);border-radius:28px;background:rgba(8,9,12,.94);box-shadow:0 8px 30px rgba(0,0,0,.42),0 0 22px rgba(232,184,75,.08);color:#e8e9eb;font:500 12px/1 system-ui,-apple-system,sans-serif;white-space:nowrap;cursor:pointer;visibility:hidden;clip-path:inset(0 calc(100% - 56px) 0 0 round 28px);transition:clip-path .34s cubic-bezier(.2,.8,.2,1),visibility 0s .34s,border-color .2s ease}#zrains-compact[data-side=left]{padding:0 66px 0 22px;clip-path:inset(0 0 0 calc(100% - 56px) round 28px)}#zrains-compact[data-open=true]{visibility:visible;clip-path:inset(-40px -40px -40px -40px round 68px);transition:clip-path .34s cubic-bezier(.2,.8,.2,1),border-color .2s ease}#zrains-compact .zr-compact-name{font-weight:700;font-size:14px;letter-spacing:-.03em;color:#f5f5f5}#zrains-compact .zr-compact-divider{width:1px;height:24px;background:rgba(255,255,255,.16);margin:0 1px}#zrains-compact .zr-compact-timer{font:700 16px/1 ui-monospace,SFMono-Regular,Consolas,monospace;letter-spacing:-.03em;color:#ffc629;font-variant-numeric:tabular-nums}#zrains-compact .zr-compact-case{font-size:13px;font-weight:550;color:#e7e8eb;min-width:65px}#zrains-compact .zr-compact-indicator{width:15px;height:15px;flex:0 0 15px;border-radius:50%;background:#18d69a;box-shadow:0 0 0 8px rgba(24,214,154,.055),0 0 12px rgba(24,214,154,.24)}#zrains-compact[data-ready=true] .zr-compact-timer{color:#18d69a}#zrains-compact:hover{border-color:rgba(255,198,41,.72)!important;box-shadow:0 8px 32px rgba(0,0,0,.48),0 0 26px rgba(255,198,41,.16)!important}#zrains-compact:focus-visible{outline:2px solid #ffc629;outline-offset:4px}@media (prefers-reduced-motion:reduce){#zrains-compact{transition:none!important}}';
        document.head.appendChild(style);
        document.body.appendChild(bar);
        bar.addEventListener('click', () => this.setOpen(true));
      }

      if (!document.getElementById('zrains-ui')) {
        const panel = document.createElement('div');
        panel.id = 'zrains-ui';
        panel.style.display = this.state.open ? 'flex' : 'none';
        panel.innerHTML = `
          <style>
            #zrains-ui {
              position: fixed; width: 320px; z-index: 2147483646; flex-direction: column; overflow: hidden;
              box-sizing: border-box; background: rgba(8,9,12,.96); color: #e8e9eb;
              border: 1px solid rgba(232,184,75,.42); border-radius: 28px;
              box-shadow: 0 8px 30px rgba(0,0,0,.42), 0 0 22px rgba(232,184,75,.08);
              font: 500 12px/1.35 system-ui, -apple-system, sans-serif; text-align: left;
              animation: zrains-grow .34s cubic-bezier(.2,.8,.2,1);
            }
            #zrains-ui[data-up=true] { flex-direction: column-reverse; }
            #zrains-ui * { box-sizing: border-box; }
            @keyframes zrains-grow {
              from { clip-path: inset(0 calc(100% - 56px) calc(100% - 56px) 0 round 28px); }
              to { clip-path: inset(0 0 0 0 round 28px); }
            }
            #zrains-ui[data-side=left] { animation-name: zrains-grow-left; }
            @keyframes zrains-grow-left {
              from { clip-path: inset(0 0 calc(100% - 56px) calc(100% - 56px) round 28px); }
              to { clip-path: inset(0 0 0 0 round 28px); }
            }
            #zrains-ui[data-up=true] { animation-name: zrains-fade; }
            @keyframes zrains-fade { from { opacity: 0; } to { opacity: 1; } }
            @media (prefers-reduced-motion: reduce) {
              #zrains-ui, #zrains-compact, #zrains-star-btn { animation: none !important; transition: none !important; }
            }
            #zrains-ui .zr-top {
              flex: 0 0 54px; display: flex; align-items: center; gap: 12px; padding: 0 13px 0 66px;
            }
            #zrains-ui[data-side=left] .zr-top { padding: 0 66px 0 13px; flex-direction: row-reverse; }
            #zrains-ui .zr-name { font-weight: 700; font-size: 14px; letter-spacing: -.03em; color: #f5f5f5; }
            #zrains-ui .zr-divider { width: 1px; height: 24px; background: rgba(255,255,255,.16); }
            #zrains-ui .zr-version { color: #8b919c; }
            #zrains-ui .zr-close-btn {
              margin-left: auto; width: 28px; height: 28px; padding: 0; border-radius: 50%; cursor: pointer;
              background: transparent; color: #e8e9eb; border: 1px solid rgba(255,255,255,.16); font-size: 15px; line-height: 1;
            }
            #zrains-ui[data-side=left] .zr-close-btn { margin: 0 auto 0 0; }
            #zrains-ui .zr-close-btn:hover { border-color: #ffc629; color: #ffc629; }
            #zrains-ui .zr-body { min-height: 0; overflow-y: auto; padding: 6px 14px 14px; }
            #zrains-ui input[type=checkbox] { accent-color: #ffc629; margin: 0; }
            #zrains-ui label { display: flex; align-items: center; gap: 6px; margin: 0; }
            #zrains-ui .zr-master {
              display: flex; align-items: center; justify-content: center; gap: 10px; width: 100%; height: 40px;
              margin-bottom: 12px; border-radius: 999px; cursor: pointer; font-weight: 700;
              background: transparent; color: #e8e9eb; border: 1px solid rgba(255,255,255,.16);
            }
            #zrains-ui .zr-master::after { content: ''; width: 10px; height: 10px; border-radius: 50%; background: #5b616b; }
            #zrains-ui .zr-master[data-running=true] { color: #ffc629; border-color: rgba(232,184,75,.55); background: rgba(232,184,75,.08); }
            #zrains-ui .zr-master[data-running=true]::after { background: #18d69a; box-shadow: 0 0 0 5px rgba(24,214,154,.08), 0 0 10px rgba(24,214,154,.35); }
            #zrains-ui .zr-mods { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 0 4px; margin-bottom: 12px; }
            #zrains-ui .zr-footer-opts { display: flex; justify-content: space-between; align-items: center; padding: 0 4px; margin-bottom: 10px; color: #c5c9d1; }
            #zrains-ui #zrains-interval {
              width: 48px; padding: 3px 6px; background: transparent; color: #ffc629;
              border: 1px solid rgba(255,255,255,.16); border-radius: 999px; text-align: center;
            }
            #zrains-ui pre {
              margin: 0; padding: 10px 12px; max-height: 100px; overflow-y: auto; white-space: pre-wrap;
              background: rgba(255,255,255,.035); border: 1px solid rgba(255,255,255,.08); border-radius: 14px;
              color: #8b919c; font: 11px/1.45 ui-monospace, SFMono-Regular, Consolas, monospace;
            }
          </style>
          <div class="zr-top">
            <span class="zr-name">ZRains</span><span class="zr-divider"></span><span class="zr-version">${this.version}</span>
            <button class="zr-close-btn" id="zrains-close" type="button" title="Close panel">×</button>
          </div>
          <div class="zr-body">
          <button class="zr-master" id="zrains-toggle" type="button" data-running="${this.state.enabled}">
            ${this.state.enabled ? 'RUNNING (Click to Stop)' : 'STOPPED (Click to Start)'}
          </button>
          <div class="zr-mods">${moduleTogglesHtml}</div>
          <div id="zrains-cases-slot"></div>
          <div class="zr-footer-opts">
            <label title="Always fetch latest files from GitHub on reload">
              <input type="checkbox" id="zrains-bust" ${bustCache ? 'checked' : ''}> Live GitHub Sync
            </label>
            <label>
              Every <input type="number" id="zrains-interval" min="1" max="300" value="${this.state.checkSec}">s
            </label>
          </div>
          <pre id="zrains-log"></pre>
          </div>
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
          e.target.dataset.running = String(this.state.enabled);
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

      this.syncLauncher();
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
      for (const type of ['pointerdown', 'keydown', 'wheel']) {
        window.addEventListener(type, (e) => { if (e.isTrusted) this.lastInput = Date.now(); }, { capture: true, passive: true });
      }
      if (navigator.locks) {
        const waiting = setTimeout(() => this.log('Core', 'Another tab is running ZRains; this one is on standby'), 1500);
        navigator.locks.request('zrains-leader', () => {
          clearTimeout(waiting);
          this.isLeader = true;
          this.runTick();
          return new Promise(() => {}); // held until this tab closes
        });
      }
      if (this.state.enabled) this.startLoop();
    },
  };

  window.ZRains = core;
})();
