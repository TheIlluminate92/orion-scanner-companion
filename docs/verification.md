# Verification

## December 5, 2026

The extension's fixture tests cover official-game route and result visibility guards, missing fields, preview before copy, and the Chromium and Firefox APIs. The legacy comparison and bot owner's separate fixture checks verified the single-mission handoff, including 10,000 synthetic exports and a full simulated publication and cleanup path. No fixture proves compatibility with the current in-game DOM or ordinary-member Discord delivery.

A temporary installation in an isolated Firefox 157.0.1 profile passed a native browser test using a synthetic result page served locally. The actual toolbar popup obtained temporary access, showed one visible mission and skipped a hidden card, and produced the expected mission, rewards, cost and numbered waves. A trusted Copy click wrote the exact preview text. The Watcher opened a single panel, performed no scan on activation, and allowed a trusted native Scan click through once without cancelling it. Firefox 140 is the manifest minimum. Native testing here used 157.0.1.

Isolated installed-extension tests in Chrome 158.0.8127.108 and Brave 158.1.100.62 opened the actual toolbar popup with temporary tab access. The popup extracted the expected mission, reward and numbered waves from a synthetic page, excluded a private marker, and enabled Copy. Chromium clipboard writes were outside that fixture.

The 0.1.1 candidate loaded in a clean Brave profile on Singularity PTS. User-observed read and clipboard checks identified five existing result cards. The selected export matched the displayed mission, target, level, PvP mode, wave count and approximate claim cost. It omitted the visible Metal reward. Issue #4 and the 0.1.2 regression fixture cover icon-labelled rewards and exclusion of hidden rows and quantities.

The 0.1.2 retest passed on Singularity in the same isolated Brave profile. The user-copied export matched the previously omitted visible Metal reward and preserved both the reward and claim cost as approximate. The exact Discord formatter accepted that export offline and displayed both quantities. The wave number was present and its arrival time remained unknown.

Ordinary-member Discord acceptance and live Watcher history behavior remain open. Browser-store publication and Origin submission are pending.

On Singularity, an expanded researched delivery card visibly exposed the Incoming Wave and Upcoming Waves sections, each with an Arrival Time cell and a Ships column. DevTools showed the time as an undated clock string. The 0.1.3 fixtures exercise the observed structure, midnight across two visible labels, hidden timing, missing waves, conflicting targets and unchanged Scanner behavior.

The installed 0.1.3 retest passed in the isolated Brave profile. The user-copied export matched the expanded two-wave delivery card's incoming and upcoming game-clock times and ship totals. The exact updated Discord formatter accepted that export offline, preserved approximate reward and claim-cost values, marked fleet composition unknown, and generated a minute-precision thread title labeled game time. Live Discord delivery was outside this check.

Review the [PTS test sequence](origin-review.md) for the remaining checks. Keep real player coordinates and private Discord binding evidence out of public test records.
