# Adoption and canary index

This index separates local canary evidence from downstream maintainer
acceptance. A canary is not an adoption claim until the downstream repository
has reviewed and merged the migration.

For event-level history, rejection reasons, and the required live validation
gate, see the [downstream migration tracker](DOWNSTREAM_TRACKER.md).

| Project | Surface | Evidence | Status |
| --- | --- | --- | --- |
| [OpenCandle](https://github.com/Kahtaf/OpenCandle) | Web and News | Local canary; [PR #145](https://github.com/Kahtaf/OpenCandle/pull/145) | Maintainer accepted |
| [intercept-mcp](https://github.com/bighippoman/intercept-mcp) | Web and News | [PR #6](https://github.com/bighippoman/intercept-mcp/pull/6) | Maintainer accepted |
| [one-search-mcp](https://github.com/yokingma/one-search-mcp) | Web | Local canary; [PR #14](https://github.com/yokingma/one-search-mcp/pull/14) | Closed without merge |
| [web3-research-mcp](https://github.com/aaronjmars/web3-research-mcp) | Web and News | [PR #46](https://github.com/aaronjmars/web3-research-mcp/pull/46) | Closed without merge |
| [n8n-nodes-duckduckgo](https://github.com/samnodehi/n8n-nodes-duckduckgo) | Web and News | [PR #34](https://github.com/samnodehi/n8n-nodes-duckduckgo/pull/34) | Closed without merge |
| [beeai-framework](https://github.com/i-am-bee/beeai-framework) | Web | Local canary; [PR #1572](https://github.com/i-am-bee/beeai-framework/pull/1572) | PR open; no maintainer acceptance |
| [@ericthered926/duckduckgo-mcp-server](https://github.com/ericthered926/duckduckgo-mcp-server) | Web and News | [Local canary](canary/2026-07-31-ericthered-mcp-server.md); [PR #2](https://github.com/ericthered926/duckduckgo-mcp-server/pull/2) | PR open; live blocked; no checks reported |
| [duckduckgo-mcp-server](https://github.com/zhsama/duckduckgo-mcp-server) | Web | [Local canary](canary/2026-07-31-zhsama-mcp-server.md); [PR #7](https://github.com/zhsama/duckduckgo-mcp-server/pull/7) | PR open; live blocked; no checks reported |
| [@devs30/local-deep-researcher](https://github.com/devs-30/local-deep-researcher) | Web | [Local canary](canary/2026-07-31-devs30-local-deep-researcher.md); [PR #1](https://github.com/devs-30/local-deep-researcher/pull/1) | PR open; live fallback result; no checks reported |

The local canary reports are under [docs/canary](canary/README.md). They record
the tested commit, package version, checks, live classification, and remaining
uncertainty. They do not prove production traffic or provider stability.

The one-search-mcp maintainer closed PR #14 on 2026-07-31. The maintainer
confirmed that the implementation passed its tests but did not adopt the new
package because the current supply-chain and long-term maintenance evidence
was not sufficient. This is a trust finding, not an API compatibility failure.

## Next sequence

The first three local anchors now cover distinct consumer shapes:

1. a high-download Web and News namespace migration;
2. a small Web-only consumer with a portable startup check; and
3. a tested Node 20 application with multiple provider fallbacks.

The live E2E gate is recorded for the three original open migration PRs. Eric
and Zhsama returned structured provider challenges; local-deep-researcher
returned mapped results through its fallback chain, without isolating the first
`ddg-kit` backend. BeeAI #1572 has no new live result in this index. Do not open
another external pull request until one of the four is merged, rejected with
new information, or requests changes. A
P1-only consumer such as `web3-research-mcp` remains blocked until Images and
Videos have an accepted compatibility design.

Use a local canary before proposing an external pull request. Do not open
mechanical migrations across every dependent. A useful anchor must produce
one of three outcomes: a merged migration, a reproducible compatibility gap,
or a documented reason that the current surface is not a fit.

Before using this index in release or promotional copy, re-check each external
pull request and the current registry version. This file is an evidence index,
not a live adoption counter.
