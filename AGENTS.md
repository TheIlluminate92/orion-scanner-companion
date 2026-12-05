# Orion Scanner Companion repository instructions

Read README.md, CONTRIBUTING.md, docs/verification.md and docs/origin-review.md before changes. The default branch uses issue-linked pull requests. Fetch current main, use a branch per change, verify the exact commit, and update the relevant documentation and dated evidence. Preserve concurrent work.

The public source is the browser extension. The Discord integration remains a separate service. Keep production configuration, private bot files, raw account data, operator records, and credentials outside this repository. Use synthetic game and Discord fixtures. Erik decides release and Origin submission. Daybreak runs against the exact reviewed candidate immediately before the Origin submission. Attach the finished shareable report to the release tracking issue and record its exact scanned commit.

Use the PTS guidance in docs/origin-review.md for candidate tests. Browser store publication requires Origin toleration for the exact candidate.
