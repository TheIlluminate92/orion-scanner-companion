import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Script, runInNewContext } from 'node:vm';

const read = path => readFileSync(new URL('../extension/' + path, import.meta.url), 'utf8');
const source = new Script(read('read-visible.js'));
const official = 'https://s808-en.ogame.gameforge.com/game/index.php?component=orion';
const fixtureElement = (text, visible = true) => ({
  innerText: text,
  textContent: text,
  getClientRects: () => visible ? [1] : [],
  closest: () => null,
});

function rewardLine(name, amount, { hiddenRow = false, hiddenAmount = false } = {}) {
  return {
    ...fixtureElement('', !hiddenRow),
    querySelector: selector => selector === '.rewardName'
      ? fixtureElement(name, false)
      : fixtureElement(amount, !hiddenAmount),
  };
}

function capture({ page = official, hidden = false, waves = '3', rewards = [] } = {}) {
  const card = {
    ...fixtureElement('', !hidden),
    querySelector: selector => selector === '.scannerResultName' ? fixtureElement('Training Convoy') : null,
    querySelectorAll: selector => selector.includes('scannerResultRow')
      ? ['400', '[9:999:15]', '5h', waves].map(value => fixtureElement(value))
      : rewards,
  };
  return JSON.parse(JSON.stringify(source.runInNewContext({
    URL,
    document: {
      querySelector: () => fixtureElement('Max. Results: 5'),
      querySelectorAll: () => [card],
    },
    window: { location: { href: page }, getComputedStyle: () => ({ visibility: 'visible', display: 'block' }) },
  })));
}

test('packaged extension has no background worker or permanent site access', () => {
  const manifest = JSON.parse(read('manifest.json'));
  assert.deepEqual(manifest.permissions, ['activeTab', 'scripting', 'clipboardWrite']);
  assert.equal(manifest.browser_specific_settings.gecko.data_collection_permissions.required[0], 'none');
  for (const key of ['background', 'host_permissions', 'content_scripts', 'externally_connectable']) {
    assert.equal(Object.hasOwn(manifest, key), false);
  }
  const watcher = read('watcher.js');
  assert.doesNotMatch(watcher, /\b(preventDefault|stopPropagation|stopImmediatePropagation|fetch|XMLHttpRequest|WebSocket|setInterval)\b/);
  assert.match(watcher, /capture: true, passive: true/);
  assert.match(watcher, /indexedDB\.open\(DB_NAME \+ ':' \+ playerId/);
  assert.match(watcher, /filter\(card => card\.getClientRects\(\)\.length/);
});

test('only visible supported result cards on the official Orion route are offered', () => {
  assert.equal(capture({ page: official.replace('gameforge.com', 'gameforge.com.example.test') }).missions, undefined);
  assert.equal(capture({ page: official.replace('component=orion', 'component=overview') }).missions, undefined);
  assert.deepEqual(capture({ hidden: true }).missions, []);
  assert.equal(capture({ waves: '21' }).missions[0].payload, undefined);
  assert.deepEqual(capture().missions[0].payload, {
    mission: { name: 'Training Convoy', coordinates: '9:999:15', level: 400 },
    waves: [{ wave: 1 }, { wave: 2 }, { wave: 3 }],
  });
});

test('visible icon-labelled rewards keep their amount and exclude hidden quantities', () => {
  const [entry] = capture({
    rewards: [
      rewardLine('Metal', '≈12,345,000'),
      rewardLine('Crystal', '900', { hiddenAmount: true }),
      rewardLine('Deuterium', '35,000', { hiddenRow: true }),
      rewardLine('Account balance', '99M'),
    ],
  }).missions;
  assert.deepEqual(entry.payload.mission.rewards, { metal: 12345000, approximate: true });
});


function captureResearched({ expanded = true, conflictingTarget = false } = {}) {
  const fields = selector => {
    if (selector === '.missionNameText') return fixtureElement('Training Convoy');
    if (selector === '.missionLevel') return fixtureElement('Level 400');
    if (selector === '.missionRouteLabels') return fixtureElement('Training Convoy [9:999:15]\nWave: 2 / 4');
    if (selector.includes('.titleTypeIcon')) return fixtureElement('PvE');
    if (selector === ':scope > .anomalyMissionDetails') return details;
    return null;
  };
  const headerCells = ['Arrival', 'Arrival\nTime', 'Mission', 'NPC', 'Coordinates', 'Ships', 'Fleet', 'Sim'];
  const row = (number, time, count, { hiddenTime = false, target = '[9:999:15]' } = {}) => ({
    ...fixtureElement(''),
    querySelectorAll: () => ['unneeded countdown', time, '', 'Wave ' + number, target, count, '', '']
      .map((value, index) => fixtureElement(value, !(index === 1 && hiddenTime))),
  });
  const section = (name, rows) => ({
    ...fixtureElement(name),
    nextElementSibling: {
      ...fixtureElement(''),
      matches: selector => selector === '.missionDetailsTable',
      querySelectorAll: selector => selector.includes('.header >')
        ? headerCells.map(value => fixtureElement(value)) : rows,
    },
  });
  const details = {
    ...fixtureElement('', expanded),
    querySelector: selector => selector === '.rewardCostsValue' ? fixtureElement('1.5M') : null,
    querySelectorAll: selector => selector === ':scope > .missionDetailsSectionTitle' ? [
      section('Incoming Wave', [row(2, '23:59:58', '27,000')]),
      section('Upcoming Waves', [
        row(3, '00:00:12', '45', conflictingTarget ? { target: '[8:999:15]' } : {}),
        row(4, '19:50:20', '2', { hiddenTime: true }),
      ]),
      section('Other fleets', [row(1, '01:02:03', '88')]),
    ] : [rewardLine('Crystal', '≈1,234,567')],
  };
  const card = { ...fixtureElement('', expanded), querySelector: fields };
  return JSON.parse(JSON.stringify(source.runInNewContext({
    URL,
    document: {
      querySelector: () => null,
      querySelectorAll: selector => selector === '#orioncomponent .anomalyMission.expanded' ? [card] : [],
    },
    window: {
      location: { href: official + '&tab=missions' },
      getComputedStyle: () => ({ visibility: 'visible', display: 'block' }),
    },
  })));
}

test('researched missions export displayed game-clock times and ship totals through midnight', () => {
  const [entry] = captureResearched().missions;
  assert.deepEqual(entry.payload, {
    mission: {
      name: 'Training Convoy', coordinates: '9:999:15', level: 400, mode: 'PVE',
      claimCostLithium: 1500000, claimCostApproximate: true,
      rewards: { crystal: 1234567, approximate: true },
    },
    waves: [
      { wave: 1 },
      { wave: 2, arrivalGameTime: '23:59:58', shipCount: 27000 },
      { wave: 3, arrivalGameTime: '00:00:12', shipCount: 45 },
      { wave: 4, shipCount: 2 },
    ],
  });
});

test('researched export ignores collapsed cards and blocks inconsistent target evidence', () => {
  assert.deepEqual(captureResearched({ expanded: false }).missions, []);
  const [entry] = captureResearched({ conflictingTarget: true }).missions;
  assert.equal(entry.payload, undefined);
});

for (const namespace of ['chrome', 'browser']) {
  test(namespace + ' popup previews the selected mission before writing the clipboard', async () => {
    const fields = new Map();
    const element = id => {
      if (!fields.has(id)) {
        fields.set(id, {
          listeners: new Map(),
          addEventListener(type, handler) { this.listeners.set(type, handler); },
          replaceChildren(option) { this.value = option.value; },
        });
      }
      return fields.get(id);
    };
    let clipboard;
    let selectedResults = capture();
    const api = {
      tabs: { query: async () => [{ id: 17, url: official }] },
      scripting: { executeScript: async ({ files, target }) => {
        assert.deepEqual([...files], ['read-visible.js']);
        assert.equal(target.tabId, 17);
        return [{ result: selectedResults }];
      } },
    };
    runInNewContext(read('popup.js'), {
      URL, [namespace]: api,
      Option: function Option(label, value) { Object.assign(this, { label, value }); },
      document: { getElementById: element },
      navigator: { clipboard: { writeText: async text => { clipboard = text; } } },
    });
    await element('read').listeners.get('click')();
    assert.equal(element('preview').hidden, false);
    assert.equal(clipboard, undefined);
    await element('copy').listeners.get('click')();
    assert.match(clipboard, /^ORION\n/);
    assert.equal(JSON.parse(clipboard.slice(6)).mission.name, 'Training Convoy');

    const largePayload = {
      mission: {
        name: 'F'.repeat(90), coordinates: '123:1234:123', level: 900, mode: 'PVP',
        claimCostLithium: 1000000000, claimCostApproximate: true,
        rewards: { metal: 150000000, crystal: 250000000, approximate: true },
      },
      waves: Array.from({ length: 20 }, (_, i) => ({ wave: i + 1, arrivalGameTime: '05:48:42', shipCount: 200000 })),
    };
    assert.ok(JSON.stringify(largePayload, null, 2).length > 2000);
    selectedResults = { missions: [{ label: 'Full card fixture', payload: largePayload }] };
    await element('read').listeners.get('click')();
    await element('copy').listeners.get('click')();
    assert.ok(clipboard.length <= 2000);
    assert.deepEqual(JSON.parse(clipboard.slice(6)), largePayload);
  });
}
