// Derived from Orion Resource Watcher v1.2.0. See the submission provenance.
(function () {
  'use strict';

  const DB_NAME = 'orion-scanner-companion-v1';
  const STORE = 'batches';
  const RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
  const SETTINGS_KEY = 'orion-scanner-companion-settings-v1';
  const BONUS_CACHE_PREFIX = 'orion-scanner-companion-bonus-v1:';
  const SCAN_BUTTON = '#scannerConfigPanel .scanButton';
  const RESOURCES = { metal: 1, crystal: 1.5, deuterium: 3 };
  const BONUS_KEYS = new Set([...Object.keys(RESOURCES), 'lithium', 'ships', 'speciesXpArtifacts', 'conversionCost']);
  const PREFERENCES = ['mode', 'target', 'basis', 'lithium'];
  const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

  const readText = (root, selector) => root.querySelector(selector)?.textContent.trim() || null;

  function amount(value) {
    const input = String(value ?? '').trim().replace(/^[≈~]\s*/, '');
    const match = input.match(/^(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?\s*(K|M|Bn|B|T)?$/i);
    if (!match) return null;
    const scale = { k: 1e3, m: 1e6, bn: 1e9, b: 1e9, t: 1e12 }[match[3]?.toLowerCase()] ?? 1;
    const parsed = Number(match[1].replaceAll(',', '') + (match[2] ?? '')) * scale;
    return Number.isFinite(parsed) && parsed <= Number.MAX_SAFE_INTEGER ? parsed : null;
  }

  function scanResultLimit(info) {
    return amount(info.match(/Max\.\s*Results:\s*(\d+)/i)?.[1]);
  }

  function readControlCenterBonuses(holder) {
    if (!holder) return null;
    const percentages = {};
    const rows = holder.querySelectorAll(
      ':scope > bonus-item-content > bonus-item-content-holder > inner-bonus-item-heading[data-toggable]'
    );
    for (const row of rows) {
      const key = row.getAttribute('data-toggable');
      if (!BONUS_KEYS.has(key)) continue;
      if (Object.hasOwn(percentages, key)) return null;
      const match = readText(row, '.subCategoryBonus')?.match(/^\+?(\d+(?:[.,]\d+)?)\s*%$/);
      if (match) percentages[key] = Number(match[1].replace(',', '.'));
    }
    return Object.keys(RESOURCES).every(key => Number.isFinite(percentages[key])) ? percentages : null;
  }

  function recentBonusSnapshot(snapshot) {
    const time = Date.parse(snapshot?.capturedAt);
    const age = Date.now() - time;
    return age >= 0 && age <= RETENTION_MS &&
      Object.keys(RESOURCES).every(key => Number.isFinite(snapshot?.percentages?.[key]));
  }

  function readCachedBonuses(storage, cacheKey) {
    if (!cacheKey) return null;
    try {
      const snapshot = JSON.parse(storage?.getItem(cacheKey));
      return recentBonusSnapshot(snapshot) ? snapshot : null;
    } catch {
      return null;
    }
  }

  function readCard(card) {
    const rewards = { metal: 0, crystal: 0, deuterium: 0 };
    let complete = !!card.querySelector('.scannerResultRewardsList');
    const rewardLines = [...card.querySelectorAll('.scannerResultRewardsList .rewardLine')].map(line => {
      const name = readText(line, '.rewardName');
      const displayed = readText(line, '.rewardAmount');
      const quantity = amount(displayed);
      const resource = name?.toLowerCase();
      if (!name) complete = false;
      if (resource && Object.hasOwn(RESOURCES, resource)) {
        if (quantity === null) complete = false;
        else rewards[resource] += quantity;
      }
      return { name, displayed, quantity };
    });
    const claimCell = card.querySelector('.scannerResultTable lithium-icon')?.closest('.cell');
    const claim = amount(claimCell?.getAttribute('data-tooltip-title')) ?? amount(claimCell?.textContent);
    const cells = [...card.querySelectorAll('.scannerResultRow:not(.header) > .cell')].map(e => e.textContent.trim());
    const gross = complete ? Object.keys(RESOURCES).reduce((sum, key) => sum + rewards[key] * RESOURCES[key], 0) : null;
    const duration = cells[2] || null;
    const components = [...(duration ?? '').matchAll(/(\d+)\s*([dhms])\b/gi)];
    return {
      card,
      name: readText(card, '.scannerResultName') || 'Unnamed anomaly',
      level: amount(cells[0]),
      target: cells[1] || null,
      duration,
      durationSeconds: components.length ? components.reduce((sum, [, value, unit]) =>
        sum + Number(value) * { d: 86400, h: 3600, m: 60, s: 1 }[unit.toLowerCase()], 0) : null,
      waves: amount(cells[3]),
      distance: amount(cells[4]),
      type: cells[5] || null,
      ruleset: readText(card, '.scannerResultTitle .scannerResultTypeIcon'),
      stars: card.querySelector('.scannerResultStars')?.children.length ?? null,
      researchAvailable: card.querySelector('button') ? !card.querySelector('button').disabled : null,
      rewards, rewardLines, claim, gross,
      briefing: readText(card, '.scannerResultBriefingRow')?.replace(/^Mission Briefing\s*/i, '') || null
    };
  }

  function compare(missions, target, lithiumValue, basis) {
    const rows = missions.map(mission => {
      const net = mission.gross === null || (mission.claim === null && lithiumValue !== 0)
        ? null : mission.gross - (mission.claim ?? 0) * lithiumValue;
      return { ...mission, net, score: basis === 'gross' ? mission.gross : net };
    }).sort((a, b) => (b.score ?? -Infinity) - (a.score ?? -Infinity));
    return { rows, match: rows.find(row => row.score !== null && row.score > target) };
  }

  function readSettings(doc) {
    const info = doc.querySelector('#scannerInfo')?.textContent ?? '';
    const selectedSource = doc.querySelector('#planetList .planetlink.active, #planetList .moonlink.active');
    const slots = info.match(/Anomaly Discovery Limit:\s*(\d+)\s*\/\s*(\d+)/i);
    return {
      selectedLevel: amount(doc.querySelector('#anomalyLevelInput')?.value),
      maximumLevel: amount(doc.querySelector('#anomalyLevelInput')?.getAttribute('max')),
      range: readText(doc, '#scannerConfigPanel .scannerRangeWrapper')?.match(/\d+\s+Systems?/i)?.[0] ?? null,
      from: readText(doc, '#scannerConfigPanel .fromRange'),
      to: readText(doc, '#scannerConfigPanel .toRange'),
      scanCostLithium: amount(readText(doc, '#scanCostValue')),
      lithiumShown: amount(readText(doc, '#lithiumAmount')),
      maxResults: scanResultLimit(info),
      discoverySlotsUsed: amount(slots?.[1]),
      discoverySlotsTotal: amount(slots?.[2]),
      source: selectedSource ? readText(selectedSource.closest('.smallplanet') ?? doc, '.planet-koords') : null,
      sourceType: selectedSource ? (selectedSource.matches('.moonlink') ? 'moon' : 'planet') : null
    };
  }

  function openHistory(w, playerId) {
    return new Promise((resolve, reject) => {
      const request = w.indexedDB.open(DB_NAME + ':' + playerId, 1);
      request.onupgradeneeded = () => {
        const store = request.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
        store.createIndex('capturedAt', 'capturedAt');
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('History is blocked by another tab.'));
    });
  }

  function historyTransaction(db, action) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readwrite');
      const store = transaction.objectStore(STORE);
      const index = store.index('capturedAt');
      const cutoff = new Date(Date.now() - RETENTION_MS).toISOString();
      const expired = index.openKeyCursor(IDBKeyRange.upperBound(cutoff, true));
      expired.onsuccess = () => {
        const cursor = expired.result;
        if (cursor) {
          store.delete(cursor.primaryKey);
          cursor.continue();
        }
      };
      let result;
      action(store, index, cutoff, value => { result = value; });
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = transaction.onerror = () => reject(transaction.error ?? new Error('History transaction failed.'));
    });
  }

  async function saveBatch(db, batch) {
    await historyTransaction(db, (store) => {
      store.add(batch);
    });
  }

  function install(doc, w) {
    const page = new URL(w.location.href);
    const universe = page.hostname.match(/^(s\d+-[a-z0-9]+(?:-[a-z0-9]+)*)\.ogame\.gameforge\.com$/i)?.[1];
    if (!universe || page.protocol !== 'https:' || page.port || page.pathname !== '/game/index.php' ||
        page.searchParams.get('component') !== 'orion') return 'Open Orion on an official OGame universe.';
    const root = doc.getElementById('orioncomponent');
    if (!root) return 'The Orion interface is not loaded.';
    if (doc.getElementById('erik-orion-watch')) return 'A Watcher panel is already active. You can still read and share a visible mission.';
    const panel = doc.createElement('section');
    panel.id = 'erik-orion-watch';
    panel.dataset.source = 'orion-scanner-companion';
    panel.setAttribute('aria-label', 'Orion resource watcher');
    panel.innerHTML = `
      <style>
        #erik-orion-watch { color:#e8f1f7;background:#152330;border:1px solid #365064;border-radius:6px;padding:10px;margin:8px 0;font:13px system-ui,sans-serif }
        #erik-orion-watch strong { font-size:15px }
        #erik-orion-watch .eow-controls { display:flex;flex-wrap:wrap;align-items:end;gap:7px;margin:8px 0 }
        #erik-orion-watch label { display:grid;gap:3px }
        #erik-orion-watch input,#erik-orion-watch select,#erik-orion-watch button { color:#e8f1f7;background:#233948;border:1px solid #58738a;border-radius:4px;padding:4px 6px;font:inherit }
        #erik-orion-watch input { width:94px }
        #erik-orion-watch button { cursor:pointer }
        #erik-orion-watch table { width:100%;font:inherit;border-collapse:collapse }
        #erik-orion-watch th,#erik-orion-watch td { text-align:right;padding:3px 5px }
        #erik-orion-watch th:first-child,#erik-orion-watch td:first-child { text-align:left }
        #erik-orion-watch .eow-match { color:#aaf5bf;font-weight:700 }
        #erik-orion-watch .eow-status[data-review] { color:#ffe39b;font-weight:700 }
        #erik-orion-watch .eow-bonuses { margin-top:4px;color:#b3c9db }
        #erik-orion-watch .eow-cost { margin:4px 0;color:#b3c9db }
        #erik-orion-watch [hidden] { display:none }
        #scannerResultHolder .erik-orion-hit { outline:2px solid #7ff5a1;outline-offset:-3px }
      </style>
      <strong>Orion resource watcher</strong>
      <div class="eow-controls">
        <label>Mode<select data-field="mode"><option value="watch">Watch + log</option><option value="log">Log only</option></select></label>
        <label data-watch-control>Minimum MSU<input data-field="target" type="text" value="10M"></label>
        <label data-watch-control>Rank by<select data-field="basis"><option value="net">After claim cost</option><option value="gross">Gross reward</option></select></label>
        <label data-watch-control>MSU / Lithium<input data-field="lithium" type="text" inputmode="decimal" value="3"></label>
        <button type="button" data-action="watch" data-watch-control>Watch</button>
        <button type="button" data-action="export">Export 7-day history</button>
      </div>
      <div role="status" aria-live="polite" class="eow-status"></div>
      <div class="eow-bonuses"></div>
      <div class="eow-cost" data-watch-control></div>
      <table data-watch-control><thead><tr><th>Mission</th><th>Metal</th><th>Crystal</th><th>Deut</th><th>Claim Li</th><th>MSU</th></tr></thead><tbody></tbody></table>
      <div role="status" class="eow-history"></div>`;

    const field = name => panel.querySelector(`[data-field="${name}"]`);
    const watch = panel.querySelector('[data-action="watch"]');
    const exportButton = panel.querySelector('[data-action="export"]');
    const status = panel.querySelector('.eow-status');
    const bonusStatus = panel.querySelector('.eow-bonuses');
    const historyStatus = panel.querySelector('.eow-history');
    const tbody = panel.querySelector('tbody');
    const watchControls = panel.querySelectorAll('[data-watch-control]');
    const playerId = doc.querySelector('meta[name="ogame-player-id"]')?.getAttribute('content')?.trim();
    const canStore = /^\d+$/.test(playerId ?? '');
    const db = canStore ? openHistory(w, playerId) : Promise.resolve(null);
    exportButton.disabled = !canStore;
    if (!canStore) historyStatus.textContent = 'History is unavailable without an account identifier.';
    const sameAccount = () => !canStore || doc.querySelector('meta[name="ogame-player-id"]')?.getAttribute('content')?.trim() === playerId;
    void db.then(database => database && historyTransaction(database, () => {}))
      .catch(() => { historyStatus.textContent = 'Local history is unavailable in this browser.'; });
    try {
      const saved = JSON.parse(w.localStorage.getItem(SETTINGS_KEY));
      for (const name of PREFERENCES) {
        if (typeof saved?.[name] === 'string') field(name).value = saved[name];
      }
    } catch { /* The watcher can run with page-local settings. */ }

    let watching = false;
    let matchedCard = null;
    let pending = null;
    let lastHolder = null;
    let lastFirstCard = null;
    let lastFingerprint = null;
    let timer;
    let storage;
    try { storage = w.localStorage; } catch { /* A snapshot can still be kept in this tab. */ }
    const bonusCacheKey = canStore ? BONUS_CACHE_PREFIX + playerId : null;
    let bonusSnapshot = readCachedBonuses(storage, bonusCacheKey);
    let observedBonusHolder = null;
    let bonusFingerprint = null;

    function refreshBonuses() {
      const holder = doc.getElementById('controlCenterBonusesHolder');
      if (holder) {
        const percentages = readControlCenterBonuses(holder);
        const fingerprint = JSON.stringify(percentages);
        if (percentages && (holder !== observedBonusHolder || fingerprint !== bonusFingerprint)) {
          bonusSnapshot = { capturedAt: new Date().toISOString(), percentages };
          observedBonusHolder = holder;
          bonusFingerprint = fingerprint;
          try {
            if (bonusCacheKey) storage?.setItem(bonusCacheKey, JSON.stringify(bonusSnapshot));
          } catch { /* Keep the snapshot in this tab if storage is unavailable. */ }
        }
      } else {
        observedBonusHolder = null;
        const cached = readCachedBonuses(storage, bonusCacheKey);
        if (cached && (!bonusSnapshot || cached.capturedAt > bonusSnapshot.capturedAt)) bonusSnapshot = cached;
      }
      if (!recentBonusSnapshot(bonusSnapshot)) bonusSnapshot = null;
      const p = bonusSnapshot?.percentages;
      const summary = p
        ? `Last observed Control Center totals · Metal ${p.metal}% · Crystal ${p.crystal}% · Deuterium ${p.deuterium}% · ${new Date(bonusSnapshot.capturedAt).toLocaleString()}`
        : 'Open Control Center to capture the current reward bonuses.';
      if (summary !== bonusStatus.textContent) bonusStatus.textContent = summary;
    }

    const scoringSettings = () => ({
      mode: field('mode').value,
      minimumMsu: amount(field('target').value),
      basis: field('basis').value,
      msuPerLithium: amount(field('lithium').value),
      tradeRatio: '3:2:1'
    });

    function refresh() {
      if (!sameAccount()) {
        pending = null;
        exportButton.disabled = true;
        historyStatus.textContent = 'The account changed. Reopen Orion to start a fresh Watcher panel.';
        return;
      }
      refreshBonuses();
      const holder = doc.getElementById('scannerResultHolder');
      if (!holder) return;
      const results = doc.getElementById('scannerResult');
      if (results && panel.nextElementSibling !== results) results.before(panel);
      if (scanResultLimit(readText(doc, '#scannerInfo') ?? '') === null) {
        pending = null;
        watching = false;
        for (const control of watchControls) control.hidden = true;
        status.textContent = 'Set the OGame interface to English to record and score scans.';
        return;
      }
      const cards = [...holder.querySelectorAll('.scannerResultCard')].filter(card => card.getClientRects().length &&
        !card.closest('[hidden], [aria-hidden="true"]') && w.getComputedStyle(card).visibility === 'visible');
      const missions = cards.map(readCard);
      const data = missions.map(({ card, researchAvailable, ...mission }) => mission);
      const fingerprint = JSON.stringify(data);
      const replaced = holder !== lastHolder || (cards[0] ?? null) !== lastFirstCard;
      const changed = fingerprint !== lastFingerprint;
      if (pending && Date.now() - pending.at > 30_000) pending = null;
      const newBatch = changed || (pending && replaced);
      const emptyResult = holder.dataset.noAnomaliesLoca &&
        holder.textContent.trim() === holder.dataset.noAnomaliesLoca.trim();
      if (pending && (missions.length || emptyResult) && newBatch) {
        const batch = {
          schemaVersion: 1,
          universe,
          capturedAt: new Date().toISOString(),
          origin: 'manual-scan',
          scan: pending?.settings ?? null,
          lithiumShownAfter: amount(readText(doc, '#lithiumAmount')),
          scoring: pending?.scoring ?? scoringSettings(),
          controlCenterBonuses: pending?.controlCenterBonuses ?? null,
          fingerprint,
          missions: data.map((mission, i) => ({ ...mission, researchAvailable: missions[i].researchAvailable }))
        };
        pending = null;
        void db.then(database => database && saveBatch(database, batch)).catch(() => {
          historyStatus.textContent = 'The scan history could not be saved.';
        });
      }
      lastHolder = holder;
      lastFirstCard = cards[0] ?? null;
      lastFingerprint = fingerprint;

      const scoring = scoringSettings();
      const { mode, minimumMsu: target, msuPerLithium: lithiumValue, basis } = scoring;
      const loggingOnly = mode === 'log';
      for (const control of watchControls) control.hidden = loggingOnly;
      if (loggingOnly) {
        watching = false;
        matchedCard = null;
      }
      const valid = target !== null && lithiumValue !== null;
      const { rows, match } = compare(missions, target ?? Infinity, lithiumValue ?? 3, basis);
      if (matchedCard && !cards.includes(matchedCard)) matchedCard = null;
      if (watching && valid && match) {
        matchedCard = match.card;
        watching = false;
      }
      for (const card of cards) card.classList.toggle('erik-orion-hit', card === matchedCard);
      watch.textContent = watching ? 'Stop watching' : 'Watch';
      watch.disabled = !valid && !watching;
      status.textContent = loggingOnly ? 'Log only. Your scans are recorded as they arrive.'
        : (!valid ? 'Enter a valid MSU target and Lithium value.'
          : matchedCard ? 'Target reached. Matching card outlined.'
            : watching ? 'Watching for a match after your next Scan.' : 'Set a target and press Watch.');
      const scanCost = amount(readText(doc, '#scanCostValue'));
      panel.querySelector('.eow-cost').textContent =
        `Trade ratio 3:2:1 · Next scan ${scanCost === null ? 'unavailable' : whole.format(scanCost) + ' Lithium'} · MSU estimates exclude scan cost, fuel and losses.`;
      tbody.replaceChildren(...rows.map(row => {
        const tr = doc.createElement('tr');
        if (row.card === matchedCard) tr.className = 'eow-match';
        const mission = row.name + (row.level === null ? '' : ` · Lv ${row.level}`) +
          (row.researchAvailable === false ? ' · unavailable' : '');
        for (const value of [mission, row.rewards.metal, row.rewards.crystal, row.rewards.deuterium, row.claim, row.score]) {
          const td = doc.createElement('td');
          td.textContent = typeof value === 'number' ? whole.format(value) : value ?? '–';
          tr.append(td);
        }
        return tr;
      }));
    }

    doc.addEventListener('click', event => {
      if (!event.isTrusted || !event.composedPath().some(node => node.matches?.(SCAN_BUTTON) && !node.disabled)) return;
      if (scanResultLimit(readText(doc, '#scannerInfo') ?? '') === null) return;
      refresh();
      pending = {
        at: Date.now(), settings: readSettings(doc), scoring: scoringSettings(),
        controlCenterBonuses: bonusSnapshot
      };
    }, { capture: true, passive: true });
    watch.addEventListener('click', () => {
      watching = !watching;
      matchedCard = null;
      refresh();
    });
    panel.addEventListener('change', () => {
      try {
        const saved = Object.fromEntries(PREFERENCES.map(name => [name, field(name).value]));
        w.localStorage.setItem(SETTINGS_KEY, JSON.stringify(saved));
      } catch { /* Current values remain usable until this page closes. */ }
      refresh();
    });
    panel.addEventListener('input', () => refresh());
    exportButton.addEventListener('click', async event => {
      if (!event.isTrusted || !canStore || !sameAccount()) return;
      try {
        const batches = await historyTransaction(await db, (store, index, cutoff, done) => {
          const request = index.getAll(IDBKeyRange.lowerBound(cutoff));
          request.onsuccess = () => done(request.result.map(({ fingerprint, ...batch }) => batch));
        });
        if (!sameAccount()) return;
        const url = w.URL.createObjectURL(new Blob([JSON.stringify({ schemaVersion: 1, batches }, null, 2)], { type: 'application/json' }));
        const link = doc.createElement('a');
        link.href = url;
        link.download = `orion-scan-history-${universe}-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        w.setTimeout(() => w.URL.revokeObjectURL(url), 1000);
        historyStatus.textContent = `Exported ${batches.length} scan batches.`;
      } catch {
        historyStatus.textContent = 'Local history could not be exported.';
      }
    });
    new MutationObserver(changes => {
      if (!changes.some(change => {
        const node = change.target.nodeType === 1 ? change.target : change.target.parentElement;
        const targets = '#scanner, #scannerConfigPanel, #scannerResult, #scannerResultHolder, #controlCenterBonusesHolder';
        return node && !panel.contains(node) && (node.closest(targets) ||
          [...change.addedNodes, ...change.removedNodes].some(affected =>
            affected.matches?.(targets) || affected.querySelector?.(targets)));
      })) return;
      w.clearTimeout(timer);
      timer = w.setTimeout(refresh, 150);
    }).observe(root, { childList: true, subtree: true, characterData: true });
    refresh();
    return 'Watcher panel opened. Native Scan controls remain unchanged.';
  }

  return install(document, window);
})();
