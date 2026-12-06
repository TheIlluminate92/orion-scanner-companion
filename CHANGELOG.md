# Changelog

## 0.1.3 · December 5, 2026

Added exports from manually expanded researched mission cards. Reads visible incoming and upcoming wave arrival times and total ships. Preserves the game clock as shown and retains placeholders for unobserved waves.

## 0.1.2 · December 5, 2026

Preserves visible possible rewards identified by a resource icon. Uses the game's label to identify the icon and reads the displayed quantity, preserving approximate values. Hidden amounts and unknown labels stay outside the export.

## 0.1.1 · December 5, 2026

Added support for Firefox's WebExtensions API namespace and Gecko manifest settings while preserving Chromium support. The Watcher now skips hidden result cards before ranking or recording them. Verified both browser namespace paths in a scripted fixture.

## 0.1.0 · December 5, 2026

Built the first Manifest V3 candidate from Orion Resource Watcher v1.2.0. Preserved local ranking and Watcher history as optional tools, removed native Scan interception from the extension, isolated history by account, and added a visible-only single-mission clipboard export with preview.

Resource Watcher v1.2.0 remains a separate legacy userscript. Its batch format and the extension's single-mission format serve different workflows.
