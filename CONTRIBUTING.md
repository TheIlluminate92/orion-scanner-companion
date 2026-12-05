# Contributing

Open or link a GitHub issue. Fetch the current default branch, create one branch per change, run the checks below, and open a pull request with the exact verification evidence. Update the relevant documentation and changelog for changes to behavior, browser permissions, storage, or the export format.

Run the source tests with Node 24.

~~~sh
node --test
~~~

Use synthetic or appropriately sanitized fixtures. Document what the extension reads, saves, and exports. Keep account data, session material and bot configuration out of Git. See [Origin review](docs/origin-review.md) for testing and distribution boundaries.
