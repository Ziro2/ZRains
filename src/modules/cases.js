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

  let nextVisitAt = 0;
  let failures = 0; // each failed visit waits longer: 30s, 60s ... up to 5 min

  const textOf = (el) => (el.innerText || '').trim();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function buttons(root, pattern) {
    return Array.from(root.querySelectorAll('button, a, [role="button"], [role="tab"]')).filter(
      // cheap text checks first; visibility and innerText force the page to re-layout
      (b) => !b.disabled && (b.textContent || '').length < 40 && !b.closest('#zrains-ui') && pattern.test(textOf(b)) && isVisible(b)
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

  // Returns true if the stored timer really changed
  function setTimer(tier, ms, coarse) {
    const now = Date.now();
    const t = caseState.tiers[tier];
    t.lastSyncTs = now;
    const target = now + (ms || 0);
    const status = ms === null ? 'READY' : 'COOLDOWN';
    // "2 DAYS" is rounded, so it must not overwrite an exact countdown
    const slack = coarse ? 86400000 : 2000;
    if (t.status === status && t.targetTs && (status === 'READY' || Math.abs(t.targetTs - target) < slack)) return false;
    Object.assign(t, { status, targetTs: target });
    return true;
  }

  // "DAILY CASE  00:13:01" rows in the Claim dropdown, whenever it is open
  function readClaimRows() {
    const rows = {};
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const match = node.nodeValue.trim().match(/^(daily|weekly|monthly) case$/i);
      const label = match && node.parentElement;
      if (!label || label.closest('#zrains-ui') || !isVisible(label)) continue;
      const tier = TIERS.find((t) => t.toLowerCase() === match[1].toLowerCase());
      const row = climb(label, (t) => /\d+:\d{2}|\d+\s*days?\b|\bclaim\b/i.test(t));
      // Skip anything bigger than a single row
      if (row && (textOf(row).match(/\bcase\b/gi) || []).length === 1) rows[tier] = textOf(row);
    }
    return rows;
  }

  function scanDomForTiers() {
    let changed = false;
    for (const [tier, text] of Object.entries(readClaimRows())) {
      const ms = parseDurationToMs(text);
      if (ms === null && !/\bclaim\b/i.test(text)) continue;
      changed = setTimer(tier, ms, /days?\b/i.test(text) && !/:/.test(text)) || changed;
    }
    for (const [tier, { card }] of Object.entries(findCards())) {
      changed = setTimer(tier, parseDurationToMs(textOf(card)), false) || changed; // no time left = ready
    }
    if (changed) persistCases();
  }

  // 1.5s grace so the site can switch the card to ready first
  const isDue = (tier) => {
    const t = caseState.tiers[tier];
    return !t.targetTs || t.status === 'READY' || t.targetTs + 1500 <= Date.now();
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
      // Right after a reload the site may still be loading, so wait for the button
      const rewards = await waitFor(() => buttons(document, /^REWARDS$/i)[0], 20000);
      if (!rewards) return false;
      await zr.jitter(150, 300);
      rewards.click();
    }
    const tab = await waitFor(findTab);
    if (!tab) return false;
    await zr.jitter(150, 300);
    tab.click();
    return Boolean(await waitFor(() => Object.keys(findCards()).length));
  }

  // The green OPEN in the Open Case window. Any kind of element counts, but the small
  // card around it must show DEMO SPIN and this tier's name, so paid cases are left alone
  function findOpen(tier) {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!/^open$/i.test(node.nodeValue.trim())) continue;
      const label = node.parentElement;
      if (label.closest('#zrains-ui') || !isVisible(label)) continue;
      const btn = label.closest('button, a, [role="button"]') || label;
      if (btn.disabled) continue;
      // Climb from the buttons until the block also holds the case name, staying small
      let card = btn;
      const has = (el, word) => el.textContent.toLowerCase().includes(word.toLowerCase());
      while (card && card.textContent.length < 200) {
        if (has(card, 'demo spin') && has(card, tier)) return { btn, card };
        card = card.parentElement;
      }
    }
    return null;
  }

  async function openCase(zr, tier) {
    let hit = findOpen(tier); // the window may already be open
    if (!hit) {
      const entry = findCards()[tier];
      if (!entry) return;
      await zr.jitter(150, 300);
      entry.btn.click();
      hit = await waitFor(() => findOpen(tier));
    }
    if (!hit) return zr.log('Cases', `${tier}: no OPEN button found`);

    await zr.jitter(150, 300);
    if (!zr.state.enabled || !caseState.autoOpen) return;
    hit.btn.click();
    zr.log('Cases', `${tier}: clicked OPEN`);
    await sleep(9000); // let the spin finish

    // First icon-only button in the window is the back arrow
    let box = hit.card;
    while (box && !/open case/i.test(box.textContent)) box = box.parentElement;
    const back = box && Array.from(box.querySelectorAll('button')).find((b) => !textOf(b));
    if (back) back.click();
    await waitFor(() => findCards()[tier], 4000);
  }

  // Keep the collapsed Dynamic Island focused on the next case that can be opened.
  function updateDynamicIsland() {
    const pill = document.getElementById('zrains-compact');
    const timerEl = document.getElementById('zrains-pill-timer');
    const caseEl = document.getElementById('zrains-pill-case');
    if (!pill || !timerEl || !caseEl) return;

    const now = Date.now();
    const ready = TIERS.find((tier) => {
      const t = caseState.tiers[tier];
      return t.status === 'READY' || (t.targetTs && t.targetTs <= now);
    });
    const known = TIERS
      .filter((tier) => {
        const t = caseState.tiers[tier];
        return t.targetTs && Number.isFinite(t.targetTs);
      })
      .sort((a, b) => caseState.tiers[a].targetTs - caseState.tiers[b].targetTs);
    const selected = ready || known[0];

    if (!selected) {
      timerEl.textContent = '--:--:--';
      caseEl.textContent = 'Syncing cases';
      pill.removeAttribute('data-ready');
      pill.title = 'Waiting for Rain.gg case cooldown data';
      return;
    }

    const t = caseState.tiers[selected];
    const isReady = Boolean(ready) || t.targetTs <= now;
    timerEl.textContent = isReady ? 'READY' : formatRemaining(t.targetTs - now);
    caseEl.textContent = `${selected} Case`;
    pill.toggleAttribute('data-ready', isReady);
    pill.title = `${selected} case: ${isReady ? 'Ready to open' : `available in ${timerEl.textContent}`}. Click to open ZRains controls.`;
  }

  function renderCasesWidget() {
    updateDynamicIsland();
    const host = document.getElementById('zrains-cases-slot') || document.getElementById('zrains-body');
    if (!host) return;

    let box = document.getElementById('zrains-cases-panel');
    if (!box) {
      box = document.createElement('div');
      box.id = 'zrains-cases-panel';
      box.style.cssText = `
        background: rgba(255,255,255,.035);
        border: 1px solid rgba(255,255,255,.08);
        border-radius: 14px;
        padding: 10px 12px;
        margin-bottom: 12px;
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
        ? '#18d69a'
        : t.status === 'COOLDOWN'
        ? '#c5c9d1'
        : '#8b919c';

      const timerText =
        t.status === 'COOLDOWN' && typeof remaining === 'number'
          ? formatRemaining(remaining)
          : isReadyNow
          ? '00:00:00'
          : '--:--:--';

      // "live" = on screen right now; otherwise the timer is counting down by itself
      const source = !t.lastSyncTs ? 'not read' : now - t.lastSyncTs < 3000 ? 'live' : 'counting';

      return `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:4px 0;border-top:1px solid rgba(255,255,255,.08);font-size:11px;">
          <div style="display:flex;align-items:center;gap:6px;">
            <strong style="width:54px;color:#f8fafc;">${tier}</strong>
            <span style="color:${badgeColor};font-weight:700;font-size:10px;">${badgeText}</span>
          </div>
          <div style="text-align:right;">
            <span data-case-timer="${tier}" style="font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-variant-numeric:tabular-nums;color:${isReadyNow ? '#18d69a' : '#ffc629'};font-weight:700;">${timerText}</span>
            <span style="color:#6b717c;font-size:10px;margin-left:5px;">(${source})</span>
          </div>
        </div>
      `;
    }).join('');

    const html = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
        <span style="font-weight:700;font-size:11px;color:#cbd5e1;">Case Timers (DOM Sync)</span>
        <label style="font-size:11px;color:#94a3b8;cursor:pointer;display:flex;align-items:center;gap:4px;">
          <input type="checkbox" id="zrains-auto-open-cases" ${caseState.autoOpen ? 'checked' : ''}>
          Auto-Open
        </label>
      </div>
      <div>${rowsHtml}</div>
    `;
    if (box.zrHtml === html) return;
    box.zrHtml = html;
    box.innerHTML = html;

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
    if (uiTickId) return;
    uiTickId = setInterval(renderCasesWidget, 1000);
    renderCasesWidget();
  }

  window.ZRains.registerModule({
    id: 'cases',
    label: 'Auto Cases',
    defaultEnabled: true,

    async onTick(zr) {
      scanDomForTiers();
      renderCasesWidget();

      if (busy || !caseState.autoOpen) return;
      if (Date.now() < nextVisitAt || !TIERS.some(isDue)) return;
      // Don't switch pages while you are clicking, typing or scrolling
      if (Date.now() - zr.lastInput < 8000) return;

      busy = true;
            try {
        // Already looking at a due case's window? Open it without navigating
        const showing = TIERS.find((t) => isDue(t) && findOpen(t));
        if (showing) await openCase(zr, showing);

        if (!TIERS.some(isDue)) return;
        if (!(await goToCases(zr))) {
          zr.log('Cases', 'Could not reach Rewards > Cases');
          return;
        }
        zr.log('Cases', 'Checked Rewards > Cases');
        scanDomForTiers();
        for (const tier of TIERS) {
          if (zr.state.enabled && caseState.autoOpen && caseState.tiers[tier].status === 'READY' && isDue(tier)) {
            await openCase(zr, tier);
            scanDomForTiers();
          }
        }
      } finally {
        failures = TIERS.some(isDue) ? failures + 1 : 0;
        nextVisitAt = Date.now() + (failures ? Math.min(10000 * 2 ** (failures - 1), 1800000) : 5000);
        busy = false;
      }
    },
  });

  startUiRefresher(); // show timers as soon as the script loads, even when stopped
})();
