# ddg-kit

An unofficial Node.js and TypeScript client for DuckDuckGo Web and News search.

Use `ddg-kit` when an application must distinguish a valid empty search from a
provider failure. `DdgError` identifies rate limits, bot challenges, timeouts,
HTTP failures, and response changes. The public API supports cancellation, one
total query deadline, and explicit proxies.

> **Release status:** `0.1.0-rc.2` is a frozen local review candidate. The
> package remains private, and no npm release or public repository exists. Use
> it only for local review and canary testing.

`ddg-kit` is not affiliated with DuckDuckGo. The project provides a greenfield
compatibility replacement for the Web and News API surface observed in
`duck-duck-scrape` consumers. It does not continue or represent that project.

## Why ddg-kit

DuckDuckGo can return a challenge page or a changed payload with an HTTP
response. A client that parses either response as zero results hides the
failure. `ddg-kit` returns a typed `DdgError` for these cases.

The package gives current Web and News consumers four migration benefits:

- **A familiar public API.** It preserves the observed `search`, `searchNews`,
  `SafeSearchType`, `SearchTimeType`, and result types.
- **Errors that callers can handle.** `DdgError.code` separates challenges,
  rate limits, timeouts, HTTP failures, response limits, and parse failures.
- **Bounded request behavior.** One logical query shares one deadline across
  Web, HTML, and Lite attempts. Callers can also cancel with `AbortSignal`.
- **Checks against the packed artifact.** The test suite installs the tarball
  in ESM and CommonJS consumers. It also checks dynamic imports, namespace and
  default imports, and type-only use.

`ddg-kit` cannot bypass DuckDuckGo rate limits or bot challenges. DuckDuckGo
does not publish a supported contract for the endpoints used here. Provider
changes can cause typed failures until the package adapts.

## Installation

After the package receives a reviewed public release:

```sh
npm install ddg-kit
```

Do not install the local candidate in production. A downstream pull request
must pin a published version or a public Git commit. It must not depend on a
local tarball path.

Requirements:

- Node.js 18.17 or newer
- ESM or CommonJS

## Quick start

```ts
import { SafeSearchType, search } from "ddg-kit";

const response = await search("Node.js AbortSignal", {
  maxResults: 5,
  safeSearch: SafeSearchType.MODERATE,
});

for (const result of response.results) {
  console.log(result.title, result.url);
}
```

News search uses the same result envelope:

```ts
import { SearchTimeType, searchNews } from "ddg-kit";

const response = await searchNews("semiconductor earnings", {
  maxResults: 5,
  time: SearchTimeType.WEEK,
});
```

## Handle failures by code

```ts
import { DdgError, search } from "ddg-kit";

try {
  const response = await search("example query");
  console.log(response.results);
} catch (error) {
  if (!(error instanceof DdgError)) {
    throw error;
  }

  switch (error.code) {
    case "BOT_CHALLENGE":
      // Respect cooldownMs. Do not retry immediately.
      console.error("DuckDuckGo returned a bot challenge", error.cooldownMs);
      break;
    case "RATE_LIMITED":
    case "TIMEOUT":
      console.error("Search can be retried later", error.code);
      break;
    default:
      console.error("Search failed", error.code, error.retryable);
  }
}
```

Use these `DdgError.code` values:

| Code | Meaning |
| --- | --- |
| `INVALID_INPUT` | The query or option value is invalid. |
| `UNSUPPORTED_OPTION` | The requested semantics cannot be preserved. |
| `TIMEOUT` | The total query deadline expired. |
| `RATE_LIMITED` | The provider returned a rate limit. |
| `BOT_CHALLENGE` | The provider returned a bot or anomaly challenge. |
| `UPSTREAM_4XX` | DuckDuckGo returned a client HTTP error. |
| `UPSTREAM_5XX` | DuckDuckGo returned a server HTTP error. |
| `PARSE_ERROR` | A provider response no longer matches the parser contract. |
| `RESPONSE_TOO_LARGE` | A response crossed the configured safety limit. |
| `UNKNOWN` | The transport failed without a more specific classification. |

Check `error.retryable` before retrying. A client enters a bounded local
cooldown after `BOT_CHALLENGE`.

## Request control

Create a client to share timeout, proxy, and cooldown policy:

```ts
import { createDdgClient } from "ddg-kit";

const client = createDdgClient({
  timeoutMs: 10_000,
  proxy: "http://127.0.0.1:8080",
  challengeCooldownMs: 60_000,
});

const controller = new AbortController();

const response = await client.search(
  "example query",
  { maxResults: 10 },
  {
    signal: controller.signal,
    timeoutMs: 5_000,
  },
);
```

Proxy selection is explicit. Pass `proxy`, set `DUCKDUCKGO_PROXY_URL`, or opt
in with `USE_PROXY=true` and `PROXY_URL`. The package ignores `HTTP_PROXY` and
`HTTPS_PROXY` to prevent ambient proxy changes.

The third argument accepts `signal`, `timeoutMs`, and `proxy`. It does not
accept arbitrary Needle options. See the [migration guide](MIGRATION.md) before
replacing an existing client that customizes headers, TLS, or request URLs.

## Supported surface

| Included | Outside the current scope |
| --- | --- |
| Web and News search | Images, video, and autocomplete |
| `search`, `searchNews`, `createDdgClient` | Public VQD/bootstrap helpers |
| Safe-search, time, locale, region, offset, max results | Spice endpoints |
| ESM and CommonJS | MCP server behavior |
| Timeout and cancellation | Aggregation and ranking |
| Explicit proxy | Token budgets |

Web representation fallback is internal. Callers do not select Web preload,
HTML, or Lite parsing paths.

## Migrating from duck-duck-scrape

Many Web and News consumers can replace the package and import source:

```diff
- import { search, SafeSearchType } from "duck-duck-scrape";
+ import { search, SafeSearchType } from "ddg-kit";
```

Review the third request argument during migration. `ddg-kit` accepts
`RequestOptions` in place of Needle options:

```ts
await search("query", searchOptions, {
  signal,
  timeoutMs: 10_000,
  proxy: false,
});
```

See [MIGRATION.md](MIGRATION.md) for VQD behavior, deliberate differences, and
rollback guidance.

## Verification evidence

The project separates author-run checks from independent acceptance. The
commands and canary reports below record author-run evidence. They do not prove
downstream adoption or independent approval.

The `0.1.0-rc.2` candidate has passed:

- 25 package tests, type checking, build, and packed-consumer tests
- packed ESM/CommonJS consumers on Node 18.17.0, 20.20.2, and 22.23.1
- tarball content inspection and production dependency audit

An independent reviewer rejected `0.1.0-rc.1` because `npm run check` failed
from a clean checkout. The root TypeScript project included a fixture that must
resolve `ddg-kit` from an installed tarball. Version `0.1.0-rc.2` excludes that
fixture from the root project and adds a regression test for the boundary. A
new independent review of `0.1.0-rc.2` remains pending.

Three downstream projects have local migration evidence:

- **`one-search-mcp`:** 55 tests and the build passed. A challenge returned
  `BOT_CHALLENGE` instead of an empty success. A positive live result still
  needs a challenge-free window.
- **`OpenCandle`:** The provider suite passed 37 tests. TypeScript and Biome
  also passed. A live News query returned three mapped results. No upstream
  maintainer has reviewed the migration.
- **`beeai-framework`:** Eight related tests, TypeScript, ESLint, and CJS/ESM
  bundling passed. A positive live result and the full DTS build remain open.

No downstream maintainer has reviewed or merged these migrations. Read the
[canary reports](docs/canary/README.md), the
[compatibility status](docs/COMPATIBILITY.md), and the
[independent review guide](docs/INDEPENDENT_REVIEW.md).

## Development

```sh
npm ci
npm run check
```

The optional Node matrix downloads pinned runtimes and installs the real packed
tarball:

```sh
npm run test:matrix
```

Default tests stay offline. Live canaries must use one query, disable automatic
retries, and never run in ordinary CI.

Before proposing a change, read [CONTRIBUTING.md](CONTRIBUTING.md). Report
security issues through the process in [SECURITY.md](SECURITY.md).

## Release integrity

A public release must tie one Git commit to one Git tag, GitHub Release, npm
package, and recorded tarball hash. The project has not used npm trusted
publishing or produced a provenance attestation.

See [CHANGELOG.md](CHANGELOG.md), the [release checklist](docs/RELEASE.md), and
the [provenance record](docs/PROVENANCE.md). The
[independent review guide](docs/INDEPENDENT_REVIEW.md) defines the acceptance
record required before publication.

## License

Apache-2.0. The [provenance record](docs/PROVENANCE.md) describes the
greenfield code origin and dependency license review.
