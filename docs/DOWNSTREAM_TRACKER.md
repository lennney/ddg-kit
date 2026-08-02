# Downstream migration tracker

Last verified: 2026-08-02 (GitHub, npm, and open-PR recheck)

This is the local event log for downstream compatibility work. It separates
local canary evidence, maintainer-reviewed adoption, live provider evidence,
and rejected proposals. A row must be updated after each external PR or live
test. Do not use this table as a download or adoption counter.

## Status values

- `MAINTAINER_ACCEPTED`: the downstream repository merged the migration.
- `PR_OPEN`: a maintainer can review the migration now.
- `PR_REJECTED`: the proposal was closed without merge; do not resubmit the
  same change until the recorded objection is addressed.
- `CANARY_VERIFIED`: local checks passed, but no maintainer has accepted the
  change.
- `LIVE_BLOCKED`: a real provider attempt was blocked by a challenge or other
  external condition.
- `LIVE_INCONCLUSIVE`: a real attempt failed, but the evidence does not yet
  separate environment failure from provider behavior.
- `LIVE_PASS_FALLBACK`: the real downstream path returned mapped results, but a
  fallback prevented isolation of the primary `ddg-kit` backend.
- `NOT_RUN`: no live provider request was made.

## Current tracker

| Project | Surface | Local evidence | External state | Live E2E | Next action |
| --- | --- | --- | --- | --- | --- |
| [OpenCandle](https://github.com/Kahtaf/OpenCandle) | Web + News | Canary; one live News query recorded | [PR #145](https://github.com/Kahtaf/OpenCandle/pull/145) merged 2026-07-29 | Partial evidence; Web live not recorded | Keep as accepted anchor; re-check on the next release only |
| [`intercept-mcp`](https://github.com/bighippoman/intercept-mcp) | Web + News | Focused migration evidence | [PR #6](https://github.com/bighippoman/intercept-mcp/pull/6) merged 2026-07-29 | Not recorded in current local evidence | Keep as accepted anchor; do not infer broad provider stability |
| [`local-deep-researcher`](https://github.com/devs-30/local-deep-researcher) | Web | Clean install, 186 tests, build, typecheck, focused ESLint; no-source alias canary passed | [PR #1](https://github.com/devs-30/local-deep-researcher/pull/1) open at `09fdb96`; no checks reported; [live note](https://github.com/devs-30/local-deep-researcher/pull/1#issuecomment-5141132898) | `LIVE_PASS_FALLBACK`: alias path returned 3 mapped results; backend source not isolated | Wait for maintainer review; do not claim a direct ddg-kit result |
| [`one-search-mcp`](https://github.com/yokingma/one-search-mcp) | Web | Local canary passed | [PR #14](https://github.com/yokingma/one-search-mcp/pull/14) closed without merge 2026-07-31 | `LIVE_BLOCKED`: DuckDuckGo challenge | Build maintenance history and independent evidence before revisiting |
| [`web3-research-mcp`](https://github.com/aaronjmars/web3-research-mcp) | Web + News; Images/Videos remain separate | PR build passed; no live request | [PR #46](https://github.com/aaronjmars/web3-research-mcp/pull/46) closed without merge 2026-07-29 | `NOT_RUN` | Do not resubmit; first address new-package trust, live evidence, and independent adoption |
| [`n8n-nodes-duckduckgo`](https://github.com/samnodehi/n8n-nodes-duckduckgo) | Web + News; Images/Videos remain separate | PR tests, build, and lint passed | [PR #34](https://github.com/samnodehi/n8n-nodes-duckduckgo/pull/34) closed without merge 2026-07-31 | `NOT_RUN` | Do not resubmit; establish a longer maintenance track and a concrete benefit |
| [`beeai-framework`](https://github.com/i-am-bee/beeai-framework) | Web | Local canary; focused tests and bundles passed | [PR #1572](https://github.com/i-am-bee/beeai-framework/pull/1572) open; no maintainer review | `LIVE_INCONCLUSIVE`: `DdgError` with `UNKNOWN` code | Wait for maintainer review; keep the Needle-to-RequestOptions and TLS-option changes explicit |
| [`@ericthered926/duckduckgo-mcp-server`](https://github.com/ericthered926/duckduckgo-mcp-server) | Web + News | Canary verified; no-source alias typecheck, build compilation, and MCP init/tools passed | [PR #2](https://github.com/ericthered926/duckduckgo-mcp-server/pull/2) open at `8f7af55`; no checks or review; [live note](https://github.com/ericthered926/duckduckgo-mcp-server/pull/2#issuecomment-5141132244) | Alias Web `LIVE_BLOCKED`; alias News `LIVE_PASS` with 3 results | Wait for maintainer review; do not infer Web stability from the News pass |
| [`duckduckgo-mcp-server`](https://github.com/zhsama/duckduckgo-mcp-server) | Web | Canary verified; no-source alias compiled and MCP init/tools passed; no automated upstream suite | [PR #7](https://github.com/zhsama/duckduckgo-mcp-server/pull/7) open at `0d79d57`; no checks or review; [live note](https://github.com/zhsama/duckduckgo-mcp-server/pull/7#issuecomment-5141132588) | Alias Web `LIVE_BLOCKED`: provider challenge | Wait for maintainer review; keep build portability limit visible |
| `n8n-nodes-duckduckgo` (hapheus) | Web + News + media | Historical census record | Repository archived | `NOT_RUN` | Exclude from outreach |

## Current next queue

There are four open migration PRs: BeeAI #1572, Eric #2, Zhsama #7, and
`local-deep-researcher` #1. Do not open a fifth downstream migration PR until
one of these is merged, rejected with new information, or requests changes.

The controlled live E2E run for each original open PR is complete. A later
no-source alias E2E kept the three consumers' legacy imports. Eric News passed
with 3 results. Eric Web and Zhsama Web returned provider challenges.
local-deep-researcher returned mapped Web results, but its fallback chain did
not isolate the first backend. Do not repeat the same query as an automatic
retry.

If the three original lightweight PRs remain unreviewed or are rejected for
the same maintenance reason, pause outreach. Build the maintenance track first:
meaningful package changes, release notes, reproducible live evidence, and
independent maintainer-run checks. Do not publish a cosmetic version only to
change the version number.

## Current ddg-kit maintenance track

- npm latest: `0.1.0`, published 2026-07-28.
- GitHub latest release: `v0.1.0`, published 2026-07-28.
- GitHub repository at recheck: 0 open issues, 0 open PRs, and no newer
  release.
- Current trust gap: no direct `ddg-kit` primary-backend `LIVE_PASS`, no
  independent maintainer-run check, and no release after `0.1.0`.
- Local live E2E runner: implemented at [`scripts/live-e2e.mjs`](../scripts/live-e2e.mjs)
  with [offline safety coverage](../test/live-e2e.test.ts); it was not used to
  make a new provider claim in this iteration.
- Local verification on 2026-07-31: 27 tests, typecheck, build,
  packed-consumer validation, and package dry-run passed.

This track is evidence to build, not a claim that the package is already
widely adopted.

## Required live E2E gate

The next live run is a validation task, not a marketing claim. It must use the
exact candidate that the consumer would install: a published version or a
frozen tarball with a recorded hash.

Record all of the following:

1. Downstream repository commit, `ddg-kit` version, artifact hash or registry
   integrity, Node version, operating system, and UTC timestamp.
2. One ordinary Web query through the consumer's real provider path. Record
   whether a non-empty result was mapped into the consumer's existing shape.
3. One News query when the consumer claims or uses News support. Record the
   same result-mapping evidence separately from Web.
4. The exact failure class for a failed run: challenge, parse error, upstream
   HTTP error, timeout, abort, or environment failure.
5. Whether the run used a proxy. Never record credentials, cookies, signed
   URLs, private headers, or reusable VQD values.

Acceptance is `LIVE_PASS` only when the required query returns valid mapped
results. A challenge or ambiguous failure is `LIVE_BLOCKED` or
`LIVE_INCONCLUSIVE`; it is not a successful empty result. An independent
maintainer-run check is stronger than an author-run check and should be
requested after a focused PR is ready.

## Rejection record

The first two high-signal rejections exposed the same trust boundary:

- `web3-research-mcp` said that a new single-maintainer package, no live
  end-to-end check, and author-owned downstream links were not enough to move
  its core search path.
- `n8n-nodes-duckduckgo` said that a new runtime dependency needs a longer
  maintenance track and broad adoption when the existing path is working.

These are maintenance and supply-chain findings, not evidence that the
current Web/News API mapping is incompatible. The next proposal must carry
new evidence rather than repeat the same compatibility diff.
