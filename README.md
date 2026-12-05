# Orion Scanner Companion

A development extension for reading visible Orion mission results. Open an Orion result page, choose a mission in the toolbar popup, and preview the `ORION` text before copying it. A separate Watcher panel can rank displayed results and keep local scan history.

The extension uses temporary active-tab access. It leaves native Scan controls to the player and works from rendered game data without background game requests. The optional Watcher stores history locally by account and universe. The clipboard export includes only the selected mission's available fields. Exact wave arrival times and fleet composition remain unknown where the result card does not show them.

This repository tracks source and verification before Origin review. Use the Singularity PTS for development testing. Normal-universe use and browser-store distribution come after Origin toleration. Read the [testing and review plan](docs/origin-review.md).

- [Compatibility and verification](docs/verification.md)
- [Discord bot showcase](docs/discord-showcase.md)
- [Changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md)

The extension was developed from Erik's Orion Resource Watcher v1.2.0. A distribution license is pending. Contributors should open an issue before proposing changes.
