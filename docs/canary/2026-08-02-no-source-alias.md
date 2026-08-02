# No-source alias E2E canary

Date: 2026-08-02

Status: the alias resolved and the downstream paths ran in three consumers;
one News path passed, one Web path passed through an unisolated fallback chain,
and two Web paths returned provider challenges

## Scope

This canary tested the published `ddg-kit@0.1.0` package under the legacy
dependency name. Each consumer kept its existing `duck-duck-scrape` source
imports. Only the dependency and lockfile changed:

```json
{
  "dependencies": {
    "duck-duck-scrape": "npm:ddg-kit@0.1.0"
  }
}
```

The test used Node.js 24.14.1 on Windows. It did not use a proxy, credentials,
cookies, or automatic retries. The npm alias resolved to the published
`ddg-kit@0.1.0` package in all three consumers.

## Results

| Consumer and commit | Package manager | Offline checks | Live downstream path | Classification |
| --- | --- | --- | --- | --- |
| `@devs30/local-deep-researcher@0.7.1` (`972fe69`) | npm | Typecheck, 186 tests, and ESM/DTS build passed | Web returned 3 mapped results through the consumer's four-backend chain | `LIVE_PASS_FALLBACK` |
| `@ericthered926/duckduckgo-mcp-server@0.6.0` (`3b93819`) | npm | Typecheck and build compilation passed; 5 CI tests passed and 3 live tests skipped | MCP initialize and tool discovery passed; Web returned a provider challenge; News returned 3 mapped results | Web `LIVE_BLOCKED`; News `LIVE_PASS` |
| `duckduckgo-mcp-server@0.1.2` (`329907e`) | pnpm | TypeScript compilation passed | MCP initialize and tool discovery passed; Web returned a provider challenge | `LIVE_BLOCKED` |

The `local-deep-researcher` result does not identify which backend returned the
results. Its normal path tries the aliased client, HTML, Lite, and Bing in
sequence. The result proves that the complete downstream path remained usable,
but it does not prove a direct `ddg-kit` Web result.

The Eric News result is a direct result through the consumer's MCP tool and the
aliased package. The two Web challenges are external provider outcomes. They
are not successful empty results and do not prove Web availability.

## Decision

The no-source alias is a valid adoption option for consumers that use only the
frozen Web and News exports. It is not a universal drop-in replacement. A
consumer must still run its tests and review the documented error behavior.
Consumers that use Images, Videos, autocomplete, public VQD helpers, or
arbitrary Needle options must not use this alias as a complete replacement.

An unchanged generic error handler still treats `DdgError` as an `Error`, but
it does not expose `DdgError.code`. A source migration remains preferable when
the application must distinguish provider challenges, rate limits, timeouts,
and parse failures.
