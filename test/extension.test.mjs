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
    const api = {
      tabs: { query: async () => [{ id: 17, url: official }] },
      scripting: { executeScript: async ({ files, target }) => {
        assert.deepEqual([...files], ['read-visible.js']);
        assert.equal(target.tabId, 17);
        return [{ result: capture() }];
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
  });
}
