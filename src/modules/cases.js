(function () {
  const TIERS = ['Daily', 'Weekly', 'Monthly'];
  const STATE_KEY = 'zrains_cases_timers_v1';

  const gm = window.ZRainsGM || {};
  function readCasesStore(fallback) {
    if (typeof gm.GM_getValue === 'function') return gm.GM_getValue(STATE_KEY, fallback);
    try {
      const raw = localStorage.getItem(STATE_KEY);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
  function writeCasesStore(val) {
    if (typeof gm.GM_setValue === 'function') return gm.GM_setValue(STATE_KEY, val);
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(val));
    } catch {}
  }

  const saved = readCasesStore({});
  const caseState = {
    autoOpen: saved.autoOpen !== false,
    tiers: {
      Daily: { status: 'UNSYNCED', targetTs: null, lastSyncTs: null, buttonRef: null },
      Weekly: { status: 'UNSYNCED', targetTs: null, lastSyncTs: null, buttonRef: null },
      Monthly: { status: 'UNSYNCED', targetTs: null, lastSyncTs: null, buttonRef: null },
      ...(saved.tiers || {}),
    },
  };

  let busy = false;
  let lastClickAt = 0;
  let uiTickId = null;

  function persistCases() {
    const cleanTiers = {};
    for (const t of TIERS) {
      cleanTiers[t] = {
        status: caseState.tiers[t].status,
        targetTs: caseState.tiers[t].targetTs,
        lastSyncTs: caseState.tiers[t].lastSyncTs,
      };
    }
    writeCasesStore({ autoOpen: caseState.autoOpen, tiers: cleanTiers });
  }

  function isVisible(el) {
    if (!el) return false;
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden' && el.offsetParent !== null;
  }

  function parseDurationToMs(text) {
    if (!text) return null;

    // 1. Match "Xd Yh Zm" or "Xh Ym Zs" style durations
    let totalMs = 0;
    let matchedUnit = false;
    const unitRegex = /(\d+)\s*(d|day|days|h|hr|hrs|hour|hours|m|min|mins|minute|minutes|s|sec|secs|second|seconds)\b/gi;
    let m;
    while ((m = unitRegex.exec(text)) !== null) {
      const val = Number(m[1]);
      const unit = m[2][0].toLowerCase();
      if (unit === 'd') totalMs += val * 86400000;
      else if (unit === 'h') totalMs += val * 3600000;
      else if (unit === 'm') totalMs += val * 60000;
      else if (unit === 's') totalMs += val * 1000;
      matchedUnit = true;
    }
    if (matchedUnit && totalMs > 0) return totalMs;

    // 2. Match HH:MM:SS or MM:SS clock countdowns
    const clockMatch = text.match(/\b(\d{1,3}):(\d{2})(?::(\d{2}))?\b/);
    if (clockMatch) {
      const a = Number(clockMatch[1]);
      const b = Number(clockMatch[2]);
      const c = clockMatch[3] !== undefined ? Number(clockMatch[3]) : null;
      if (c !== null) {
        return ((a * 3600) + (b * 60) + c) * 1000;
      }
      return ((a * 60) + b) * 1000;
    }

    return null;
  }

  function formatRemaining(ms) {
    if (typeof ms !== 'number' || !Number.isFinite(ms)) return '--:--:--';
    const clamped = Math.max(0, Math.floor(ms / 1000));
    const days = Math.floor(clamped / 86400);
    const hours = Math.floor((clamped % 86400) / 3600);
    const mins = Math.floor((clamped % 3600) / 60);
    const secs = clamped % 60;
    const pad = (n) => String(n).padStart(2, '0');
    if (days > 0) return `${days}d ${pad(hours)}:${pad(mins)}:${pad(secs)}`;
    return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  }

  function findActionButton(root) {
    const btns = Array.from(root.querySelectorAll('button, a, [role="button"]'));
    return btns.find((btn) => {
      if (btn.disabled || !isVisible(btn)) return false;
      const t = (btn.innerText || btn.textContent || '').trim().toUpperCase();
      return /^(VIEW|OPEN|OPEN CASE|CLAIM)$/.test(t);
    });
  }

  function scanDomForTiers() {
    const now = Date.now();
    const candidates = Array.from(document.querySelectorAll('div, section, article, li'));

    for (const tier of TIERS) {
      const upperTier = tier.toUpperCase();
      let bestCard = null;
      let bestDurationMs = null;
      let bestBtn = null;

      for (const el of candidates) {
        if (!isVisible(el)) continue;
        if (el.children.length > 14) continue;
        const rawText = (el.innerText || '').trim();
        if (!rawText || rawText.length > 500) continue;

        const upperText = rawText.toUpperCase();
        // Ensure tier word appears cleanly (avoid matching "Daily" inside unrelated blocks if possible)
        const hasTier = new RegExp(`\\b${upperTier}\\b`).test(upperText);
        if (!hasTier) continue;

        // Avoid huge parent wrappers that contain multiple tiers at once
        const otherTiersCount = TIERS.filter(
          (other) => other !== tier && new RegExp(`\\b${other.toUpperCase()}\\b`).test(upperText)
        ).length;
        if (otherTiersCount > 0) continue;

        const durMs = parseDurationToMs(rawText);
        const btn = findActionButton(el);

        if (durMs !== null || btn) {
          bestCard = el;
          bestDurationMs = durMs;
          bestBtn = btn || null;
          // Prefer leaf-ish cards with a timer or button
          if (el.children.length <= 8) break;
        }
      }

      const entry = caseState.tiers[tier];
      entry.lastSyncTs = now;
      entry.buttonRef = bestBtn;

      if (bestCard) {
        if (bestDurationMs !== null) {
          entry.status = 'COOLDOWN';
          entry.targetTs = now + bestDurationMs;
        } else if (bestBtn) {
          entry.status = 'READY';
          entry.targetTs = now;
        } else {
          entry.status = 'SEEN';
        }
      } else {
        // Not currently rendered in DOM; keep existing targetTs if still in the future
        if (!entry.targetTs || entry.targetTs <= now) {
          entry.status = 'NOT IN DOM';
        }
      }
    }

    persistCases();
  }

  function renderCasesWidget() {
    const host = document.getElementById('zrains-body');
    if (!host) return;

    let box = document.getElementById('zrains-cases-panel');
    if (!box) {
      box = document.createElement('div');
      box.id = 'zrains-cases-panel';
      box.style.cssText = `
        background: #0c1018;
        border: 1px solid #222c40;
        border-radius: 8px;
        padding: 8px;
        margin-bottom: 8px;
      `;
      const modsEl = host.querySelector('.zr-mods');
      if (modsEl && modsEl.nextSibling) {
        host.insertBefore(box, modsEl.nextSibling);
      } else {
        host.prepend(box);
      }
    }

    const now = Date.now();
    const rowsHtml = TIERS.map((tier) => {
      const t = caseState.tiers[tier];
      const remaining = t.targetTs ? t.targetTs - now : null;
      const isReadyNow =
        t.status === 'READY' || (typeof remaining === 'number' && remaining <= 0 && t.targetTs !== null);

      const badgeText = isReadyNow ? 'READY' : t.status;
      const badgeColor = isReadyNow
        ? '#22c55e'
        : t.status === 'COOLDOWN'
        ? '#38bdf8'
        : '#94a3b8';

      const timerText =
        t.status === 'COOLDOWN' && typeof remaining === 'number'
          ? formatRemaining(remaining)
          : isReadyNow
          ? '00:00:00'
          : '--:--:--';

      const syncedAgo = t.lastSyncTs
        ? `${Math.max(0, Math.round((now - t.lastSyncTs) / 1000))}s ago`
        : 'never';

      return `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:4px 0;border-bottom:1px solid #182030;font-size:11px;">
          <div style="display:flex;align-items:center;gap:6px;">
            <strong style="width:54px;color:#f8fafc;">${tier}</strong>
            <span style="color:${badgeColor};font-weight:700;font-size:10px;">${badgeText}</span>
          </div>
          <div style="text-align:right;">
            <span data-case-timer="${tier}" style="font-family:monospace;color:#e2e8f0;font-weight:600;">${timerText}</span>
            <span style="color:#64748b;font-size:10px;margin-left:5px;">(${syncedAgo})</span>
          </div>
        </div>
      `;
    }).join('');

    box.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
        <span style="font-weight:700;font-size:11px;color:#cbd5e1;">Case Timers (DOM Sync)</span>
        <label style="font-size:11px;color:#94a3b8;cursor:pointer;display:flex;align-items:center;gap:4px;">
          <input type="checkbox" id="zrains-auto-open-cases" ${caseState.autoOpen ? 'checked' : ''}>
          Auto-Open
        </label>
      </div>
      <div>${rowsHtml}</div>
    `;

    const autoOpenCb = document.getElementById('zrains-auto-open-cases');
    if (autoOpenCb && !autoOpenCb.dataset.bound) {
      autoOpenCb.dataset.bound = '1';
      autoOpenCb.addEventListener('change', (e) => {
        caseState.autoOpen = e.target.checked;
        persistCases();
      });
    }
  }

  function startUiRefresher() {
    if (uiTickId) clearInterval(uiTickId);
    uiTickId = setInterval(() => {
      if (document.getElementById('zrains-body')) {
        renderCasesWidget();
      }
    }, 1000);
  }

  window.ZRains.registerModule({
    id: 'cases',
    label: 'Auto Cases',
    defaultEnabled: true,

    async onTick(zr) {
      startUiRefresher();
      scanDomForTiers();
      renderCasesWidget();

      if (busy) return;
      if (!caseState.autoOpen) return;
      if (Date.now() - lastClickAt < 2500) return;

      busy = true;
      try {
        // 1. If an OPEN button is visible inside an active case modal/view, click it
        const modalOpenBtn = Array.from(document.querySelectorAll('button')).find((btn) => {
          if (btn.disabled || !isVisible(btn)) return false;
          const label = (btn.innerText || '').trim().toUpperCase();
          return label === 'OPEN' || label === 'OPEN CASE';
        });

        if (modalOpenBtn) {
          await zr.jitter(300, 750);
          modalOpenBtn.click();
          lastClickAt = Date.now();
          zr.log('Cases', 'Clicked OPEN button');
          return;
        }

        // 2. Otherwise click the action button on the first READY tier (Daily -> Weekly -> Monthly)
        for (const tier of TIERS) {
          const entry = caseState.tiers[tier];
          const remaining = entry.targetTs ? entry.targetTs - Date.now() : null;
          const ready =
            entry.status === 'READY' ||
            (typeof remaining === 'number' && remaining <= 0 && entry.targetTs !== null);

          if (ready && entry.buttonRef && isVisible(entry.buttonRef) && !entry.buttonRef.disabled) {
            await zr.jitter(300, 800);
            entry.buttonRef.click();
            lastClickAt = Date.now();
            zr.log('Cases', `Triggered ${tier} case button`);
            return;
          }
        }
      } finally {
        busy = false;
      }
    },
  });
})();
