# Downstream canary evidence

These reports record local migrations in temporary clones. They describe the
upstream commit, changed surface, checks, live result, and remaining
uncertainty.

- [`one-search-mcp`](2026-07-28-one-search-mcp.md):
  [PR #14](https://github.com/yokingma/one-search-mcp/pull/14) closed without
  merge on 2026-07-31. The implementation passed its tests, but the maintainer
  requested a more established maintenance track and independent long-term
  adoption evidence.
- [`OpenCandle`](2026-07-28-opencandle.md)
- [`beeai-framework`](2026-07-28-beeai-framework.md)
- [`@ericthered926/duckduckgo-mcp-server`](2026-07-31-ericthered-mcp-server.md)
- [`duckduckgo-mcp-server`](2026-07-31-zhsama-mcp-server.md)
- [`@devs30/local-deep-researcher`](2026-07-31-devs30-local-deep-researcher.md)
- [No-source npm alias across three downstream consumers](2026-08-02-no-source-alias.md)

The reports show which local migration checks passed and which limits remain.

The [adoption index](../ADOPTERS.md) records the current distinction between
local canaries and downstream maintainer acceptance.

## External adoption records

- [OpenCandle PR #145](https://github.com/Kahtaf/OpenCandle/pull/145) merged on
  2026-07-29.
- [`intercept-mcp` PR #6](https://github.com/bighippoman/intercept-mcp/pull/6)
  merged on 2026-07-29.

These merges show maintainer acceptance of focused downstream changes. They do
not prove broad production adoption, provider stability, or a service-level
agreement. The local reports above remain author-run canary evidence.
