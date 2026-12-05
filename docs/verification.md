# Verification

## December 5, 2026

The extension's fixture tests cover official-game route and result visibility guards, missing fields, preview before copy, and the Chromium and Firefox APIs. The legacy comparison and bot owner's separate fixture checks verified the single-mission handoff, including 10,000 synthetic exports and a full simulated publication and cleanup path. No fixture proves compatibility with the current in-game DOM or ordinary-member Discord delivery.

A temporary installation in an isolated Firefox 157.0.1 profile passed a native browser test using a synthetic result page served locally. The actual toolbar popup obtained temporary access, showed one visible mission and skipped a hidden card, and produced the expected mission, rewards, cost and numbered waves. A trusted Copy click wrote the exact preview text. The Watcher opened a single panel, performed no scan on activation, and allowed a trusted native Scan click through once without cancelling it. Firefox 140 is the manifest minimum. Native testing here used 157.0.1.

Isolated installed-extension tests in Chrome 158.0.8127.108 and Brave 158.1.100.62 opened the actual toolbar popup with temporary tab access. The popup extracted the expected mission, reward and numbered waves from a synthetic page, excluded a private marker, and enabled Copy. Chromium clipboard writes were outside that fixture.

Current PTS markup, ordinary-member Discord acceptance, browser-store publication, and Origin submission remain open.

Review the [PTS test sequence](origin-review.md) for the remaining checks. Keep real player coordinates and private Discord binding evidence out of public test records.
