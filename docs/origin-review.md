# Origin review and test sequence

## Test in Singularity

The Origin ToolDev testing guidance identifies **Singularity**, also shown as **en_808**, in the Pioneers Lobby for development testing. Use a separate Brave, Chrome, or Firefox profile with Tampermonkey and other OGame add-ons absent. Temporarily load the candidate extension in that isolated profile and test the exact revision. Keep normal-universe testing for a version listed as tolerated. [ToolDev guidance](https://forum.origin.ogame.gameforge.com/forum/thread/560-request-for-extension-development-guidelines-authorization/?postID=1565)

On a current English Orion results page, compare the intended mission name, target, wave count, visible rewards and lithium cost after selecting the card. Verify the preview and clipboard text, and keep missing arrival and fleet details unknown. Open the optional Watcher, perform only the intended native actions, and verify local history isn't carried between test accounts. Check that the extension leaves the native Scan click alone.

Test the Discord flow separately with synthetic data in a private destination. An ordinary member submits and confirms Publish. Check preview privacy, exact role notification, create and readback before cleanup, and failure preserving the original paste. Reuse the known bot integration and test it through its proper owner.

## Freeze, scan, and submit

1. Record passing test evidence and pin the final source commit and archive SHA-256.
2. Run Daybreak against that exact commit immediately before OGame submission. After the run is complete, attach the publication-reviewed report to the GitHub tracking issue and record the scan ID, scanned SHA, completion date and dispositions. Preserve any private evidence separately. Any source changes requiring remediation must land before the submission candidate is re-frozen.
3. Prepare the Origin submission with the readable source, screenshots or demo, full data handling and feature list, and the exact reviewed version. Origin also reviews how live scraped data is handled, so disclose the manual Discord path, including its optional mention. Record the owner-approved public credit, license and contact.
4. Submit only on the owner's direction. Wait for Origin toleration before browser-store publication. [Official template](https://forum.origin.ogame.gameforge.com/forum/thread/332-tool-submission-template/) · [Submission guidelines](https://forum.origin.ogame.gameforge.com/forum/thread/318-read-first-do-i-need-to-submit-my-tool-submission-guidelines/)
