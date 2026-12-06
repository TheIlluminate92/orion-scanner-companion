// Derived from Orion Resource Watcher v1.2.0. See the submission provenance.
(function () {
  'use strict';

  function amount(value) {
    const input = String(value ?? '').trim().replace(/^[≈~]\s*/, '');
    const match = input.match(/^(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?\s*(K|M|Bn|B|T)?$/i);
    if (!match) return null;
    const scale = { k: 1e3, m: 1e6, bn: 1e9, b: 1e9, t: 1e12 }[match[3]?.toLowerCase()] ?? 1;
    const parsed = Number(match[1].replaceAll(',', '') + (match[2] ?? '')) * scale;
    return Number.isFinite(parsed) && parsed <= Number.MAX_SAFE_INTEGER ? parsed : null;
  }



  function visible(element) {
    if (!element.getClientRects().length || element.closest('[hidden], [aria-hidden="true"]')) return false;
    const style = window.getComputedStyle(element);
    return style.visibility === 'visible' && style.display !== 'none';
  }

  function makePayload(card) {
    const cells = [...card.querySelectorAll('.scannerResultRow:not(.header) > .cell')];
    const cellText = index => cells[index] && visible(cells[index]) ? cells[index].innerText.trim() : '';
    const label = card.querySelector('.scannerResultName');
    const name = label && visible(label) ? label.innerText.trim().slice(0, 90) : '';
    const coordinates = cellText(1).replace(/^\[([\d:]+)\]$/, '$1');
    const waves = amount(cellText(3));
    if (!/[\p{L}\p{N}]/u.test(name) || !/^\d{1,3}:\d{1,4}:\d{1,3}$/.test(coordinates) ||
        !Number.isInteger(waves) || waves < 1 || waves > 20) {
      return { label: name || 'Unrecognized mission', detail: 'The visible card lacks a supported name, target, or wave count.' };
    }

    const mission = { name, coordinates };
    const level = amount(cellText(0));
    if (Number.isSafeInteger(level) && level > 0) mission.level = level;
    const mode = card.querySelector('.scannerResultTitle .scannerResultTypeIcon');
    const modeText = mode && visible(mode) ? mode.innerText.trim().toUpperCase() : '';
    if (modeText === 'PVP' || modeText === 'PVE') mission.mode = modeText;
    const claimCell = card.querySelector('.scannerResultTable lithium-icon')?.closest('.cell');
    const claimText = claimCell && visible(claimCell) ? claimCell.innerText.trim() : '';
    const claim = amount(claimText);
    if (Number.isSafeInteger(claim) && claim >= 0) {
      mission.claimCostLithium = claim;
      if (/[≈~KMBT]/i.test(claimText)) mission.claimCostApproximate = true;
    }
    const rewardKeys = new Map([['metal', 'metal'], ['crystal', 'crystal'], ['deuterium', 'deuterium'],
      ['ships', 'ships'], ['artifacts', 'artifacts'], ['lifeform xp', 'lifeformXp']]);
    const rewards = {};
    for (const line of card.querySelectorAll('.scannerResultRewardsList .rewardLine')) {
      const name = line.querySelector('.rewardName');
      const displayed = line.querySelector('.rewardAmount');
      if (!visible(line) || !name || !displayed || !visible(displayed)) continue;
      // The game can display a resource icon and keep its semantic name off-screen.
      // Use the allowlisted name to identify the icon, with quantity from visible text.
      const reward = rewardKeys.get(name.textContent.trim().toLowerCase());
      const quantity = amount(displayed.innerText);
      if (!reward || !Number.isSafeInteger(quantity) || quantity <= 0) continue;
      const total = (rewards[reward] ?? 0) + quantity;
      if (!Number.isSafeInteger(total)) continue;
      rewards[reward] = total;
      if (/[≈~KMBT]/i.test(displayed.innerText)) rewards.approximate = true;
    }
    if (Object.keys(rewards).length) mission.rewards = rewards;
    return {
      label: name + ' · ' + coordinates,
      detail: waves + (waves === 1 ? ' wave' : ' waves') + ' · Exact arrival and fleet composition are unavailable on this view.',
      payload: { mission, waves: Array.from({ length: waves }, (_, i) => ({ wave: i + 1 })) }
    };
  }

  const page = new URL(window.location.href);
  if (!/^s\d+-[a-z0-9]+(?:-[a-z0-9]+)*\.ogame\.gameforge\.com$/i.test(page.hostname) ||
      page.protocol !== 'https:' || page.port || page.pathname !== '/game/index.php' ||
      page.searchParams.get('component') !== 'orion') return { message: 'Open Orion on an official OGame universe.' };
  const info = document.querySelector('#scannerInfo')?.textContent ?? '';
  if (!/Max\.\s*Results:\s*\d+/i.test(info)) return { message: 'Open visible results in the English Orion Scanner.' };
  const cards = [...document.querySelectorAll('#scannerResultHolder .scannerResultCard')].filter(visible).slice(0, 50);
  return {
    missions: cards.map(makePayload),
    message: cards.length ? 'Review the fields before copying a mission.' : 'There are no visible mission results on this page.'
  };
})();
