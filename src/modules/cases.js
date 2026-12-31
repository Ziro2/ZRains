(function () {
  const TIERS = ['Daily', 'Weekly', 'Monthly'];
  const STATE_KEY = 'zrains_cases_timers_v3';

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
      Daily: { status: 'UNSYNCED', targetTs: null, lastSyncTs: null },
      Weekly: { status: 'UNSYNCED', targetTs: null, lastSyncTs: null },
      Monthly: { status: 'UNSYNCED', targetTs: null, lastSyncTs: null },
      ...(saved.tiers || {}),
    },
  };

  let busy = false;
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

    let totalMs = 0;
    const unitRegex = /(\d+)\s*(d|day|days|h|hr|hrs|hour|hours|m|min|mins|minute|minutes|s|sec|secs|second|seconds)\b/gi;
    let m;
    while ((m = unitRegex.exec(text)) !== null) {
      const unit = m[2][0].toLowerCase();
      totalMs += Number(m[1]) * { d: 86400000, h: 3600000, m: 60000, s: 1000 }[unit];
    }

    const clock = text.match(/\b(\d{1,3}):(\d{2})(?::(\d{2}))?\b/);
    if (clock) {
      const [a, b] = [Number(clock[1]), Number(clock[2])];
      totalMs += clock[3] !== undefined
        ? (a * 3600 + b * 60 + Number(clock[3])) * 1000
        : (a * 60 + b) * 1000;
    }

    return totalMs > 0 ? totalMs : null;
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

  const RETRY_MS = 5 * 60000; // don't reopen Rewards more often than this
  let nextVisitAt = 0;

  const textOf = (el) => (el.innerText || '').trim();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function buttons(root, pattern) {
    return Array.from(root.querySelectorAll('button, a, [role="button"], [role="tab"]')).filter(
      (b) => !b.disabled && !b.closest('#zrains-ui') && isVisible(b) && pattern.test(textOf(b))
    );
  }

  function climb(el, test) {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (test(textOf(n))) return n;
    }
    return null;
  }

  async function waitFor(find, ms = 8000) {
    for (let t = 0; t < ms; t += 250) {
      const found = find();
      if (found) return found;
      await sleep(250);
    }
    return null;
  }

  // Reward cards in Rewards > Cases: "Diamond Daily", countdown, VIEW
  function findCards() {
    const cards = {};
    for (const btn of buttons(document, /^VIEW$/i)) {
      const card = climb(btn, (t) => /\b(daily|weekly|monthly)\b/i.test(t));
      if (!card) continue;
      const found = TIERS.filter((t) => new RegExp(`\\b${t}\\b`, 'i').test(textOf(card)));
      if (found.length === 1) cards[found[0]] = { card, btn };
    }
    return cards;
  }

  function scanDomForTiers() {
    const now = Date.now();
    for (const [tier, { card }] of Object.entries(findCards())) {
      const ms = parseDurationToMs(textOf(card)); // no time left = ready
      Object.assign(caseState.tiers[tier], {
        status: ms === null ? 'READY' : 'COOLDOWN',
        targetTs: now + (ms || 0),
        lastSyncTs: now,
      });
    }
    persistCases();
  }

  const isDue = (tier) => {
    const t = caseState.tiers[tier];
    return !t.targetTs || t.targetTs <= Date.now();
  };

  async function goToCases(zr) {
    if (Object.keys(findCards()).length) return true;

    // The CASES tab is the one next to OVERVIEW and BOOSTS (not the sidebar link)
    const findTab = () =>
      buttons(document, /^CASES$/i).find((b) => {
        const bar = climb(b, (t) => /overview/i.test(t));
        return bar && /boosts/i.test(textOf(bar)) && textOf(bar).length < 1500;
      });

    if (!findTab()) {
      const rewards = buttons(document, /^REWARDS$/i)[0];
      if (!rewards) return false;
      await zr.jitter(300, 700);
      rewards.click();
    }
    const tab = await waitFor(findTab);
    if (!tab) return false;
    await zr.jitter(300, 700);
    tab.click();
    return Boolean(await waitFor(() => Object.keys(findCards()).length));
  }

  async function openCase(zr, tier) {
    const entry = findCards()[tier];
    if (!entry) return;
    await zr.jitter(300, 800);
    entry.btn.click();

    // Green OPEN inside the "Open Case" window for this tier only
    const hit = await waitFor(() => {
      for (const btn of buttons(document, /^OPEN$/i)) {
        const box = climb(btn, (t) => /open case/i.test(t));
        if (box && new RegExp(`\\b${tier}\\b`, 'i').test(textOf(box))) return { btn, box };
      }
      return null;
    });
    if (!hit) return zr.log('Cases', `${tier}: no OPEN button found`);
    if (!zr.state.enabled || !caseState.autoOpen) return;

    await zr.jitter(400, 900);
    hit.btn.click();
    zr.log('Cases', `Opened ${tier} case`);
    await sleep(9000); // let the spin finish

    // First icon-only button in the window is the back arrow
    const back = Array.from(hit.box.querySelectorAll('button')).find((b) => !textOf(b));
    if (back) back.click();
    await waitFor(() => findCards()[tier], 4000);
  }

  function renderCasesWidget() {
    const host = document.getElementById('zrains-cases-slot') || document.getElementById('zrains-body');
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
      host.appendChild(box);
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

      if (busy || !caseState.autoOpen) return;
      if (Date.now() < nextVisitAt || !TIERS.some(isDue)) return;

      busy = true;
      nextVisitAt = Date.now() + RETRY_MS;
      try {
        if (!(await goToCases(zr))) return zr.log('Cases', 'Could not reach Rewards > Cases');
        scanDomForTiers();
        for (const tier of TIERS) {
          if (zr.state.enabled && caseState.autoOpen && caseState.tiers[tier].status === 'READY' && isDue(tier)) {
            await openCase(zr, tier);
            scanDomForTiers();
          }
        }
      } finally {
        busy = false;
      }
    },
  });
})();
