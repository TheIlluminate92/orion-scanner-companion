'use strict';

const extensionApi = globalThis.browser ?? globalThis.chrome;
const read = document.getElementById('read');
const watch = document.getElementById('watch');
const copy = document.getElementById('copy');
const select = document.getElementById('mission');
const output = document.getElementById('export');
const status = document.getElementById('status');
const preview = document.getElementById('preview');
const summary = document.getElementById('summary');
const discordMessageLimit = 2000;
let missions = [];

function showMission() {
  const selected = missions[Number(select.value)];
  const payload = selected?.payload;
  const formatted = payload ? 'ORION\n' + JSON.stringify(payload, null, 2) : '';
  output.value = formatted.length > discordMessageLimit ? 'ORION\n' + JSON.stringify(payload) : formatted;
  copy.disabled = !payload;
  summary.textContent = selected?.detail ?? '';
}

async function runPageScript(file) {
  const [tab] = await extensionApi.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url) throw new Error('Open an OGame universe tab and try again.');
  const page = new URL(tab.url);
  if (!/^s\d+-[a-z0-9]+(?:-[a-z0-9]+)*\.ogame\.gameforge\.com$/i.test(page.hostname) ||
      page.protocol !== 'https:' || page.port || page.pathname !== '/game/index.php' ||
      page.searchParams.get('component') !== 'orion') {
    throw new Error('Open the Orion Scanner or Control Center in an official OGame universe.');
  }
  const [result] = await extensionApi.scripting.executeScript({ target: { tabId: tab.id }, files: [file] });
  return result?.result;
}

read.addEventListener('click', async () => {
  read.disabled = true;
  copy.disabled = true;
  preview.hidden = true;
  status.textContent = '';
  try {
    const result = await runPageScript('read-visible.js');
    missions = result?.missions ?? [];
    select.replaceChildren(...missions.map((mission, i) => new Option(mission.label, String(i))));
    preview.hidden = !missions.length;
    if (missions.length) showMission();
    status.textContent = result?.message ?? 'No visible mission results.';
  } catch (error) {
    status.textContent = error.message;
  } finally {
    read.disabled = false;
  }
});

watch.addEventListener('click', async () => {
  watch.disabled = true;
  try {
    status.textContent = await runPageScript('watcher.js') ?? 'No Watcher panel was opened.';
  } catch (error) {
    status.textContent = error.message;
  } finally {
    watch.disabled = false;
  }
});

select.addEventListener('change', showMission);
copy.addEventListener('click', async () => {
  const selected = missions[Number(select.value)];
  if (!selected?.payload) return;
  try {
    await navigator.clipboard.writeText(output.value);
    status.textContent = output.value.length > discordMessageLimit
      ? 'Copied. This export exceeds the standard Discord message limit.'
      : 'Copied. Paste it into Discord when you are ready to share.';
  } catch {
    output.select();
    status.textContent = 'Clipboard access was unavailable. Copy the selected text manually.';
  }
});
