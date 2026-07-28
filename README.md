# ddg-kit

An unofficial Node.js and TypeScript client for DuckDuckGo Web and News search.

`ddg-kit` gives applications a small search API with explicit failure modes,
request cancellation, one total timeout, and tested ESM/CommonJS packaging.

> **Release status:** the project is a local release candidate. No npm version
> or public repository exists yet. Do not add `ddg-kit` to a production
> dependency until a reviewed public release is available.

`ddg-kit` is not affiliated with DuckDuckGo. It is a greenfield compatibility
replacement for the Web and News API surface used by
`duck-duck-scrape` consumers. It is not a continuation of that project.

## Why ddg-kit

Search clients fail in ways that look like valid empty searches. A provider may
return a bot challenge, rate limit, truncated response, changed payload, or
timeout. `ddg-kit` reports those cases as typed errors instead of returning
`{ noResults: true, results: [] }`.

The package focuses on five properties:

- **Low migration cost.** It preserves the commonly observed `search`,
  `searchNews`, `SafeSearchType`, `SearchTimeType`, and result types.
- **Explicit failures.** Callers receive `DdgError` codes for challenges, rate
  limits, timeouts, HTTP failures, response limits, and parse changes.
- **Bounded requests.** One logical query shares one deadline across Web,
  HTML, and Lite representation attempts.
- **Controlled networking.** Callers can cancel with `AbortSignal` and configure
  a proxy without exposing transport internals.
- **Real package checks.** Tests install the packed tarball through ESM,
  CommonJS, dynamic import, namespace, default, and type-only consumers.

The package does not promise to bypass DuckDuckGo rate limits or bot
challenges. DuckDuckGo does not publish a supported contract for the endpoints
used here, so provider changes can still cause typed failures.

## Installation

After a release is published:

```sh
npm install ddg-kit
```

Until then, use the repository only for local review and canary testing. Formal
downstream pull requests must pin a published version or a public Git commit,
not a local tarball path.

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

`DdgError.code` can be:

| Code | Meaning |
| --- | --- |
| `INVALID_INPUT` | The query or option value is invalid. |
| `UNSUPPORTED_OPTION` | The requested semantics cannot be preserved. |
| `TIMEOUT` | The total query deadline expired. |
| `RATE_LIMITED` | The provider returned a rate limit. |
| `BOT_CHALLENGE` | The provider returned a bot or anomaly challenge. |
| `UPSTREAM_4XX` / `UPSTREAM_5XX` | The provider rejected or failed the request. |
| `PARSE_ERROR` | A provider response no longer matches the parser contract. |
| `RESPONSE_TOO_LARGE` | A response crossed the configured safety limit. |
| `UNKNOWN` | The transport failed without a more specific classification. |

Check `error.retryable` before retrying. A client enters a bounded local
cooldown after `BOT_CHALLENGE`.

## Request control

Create a client when an application needs shared timeout, proxy, or cooldown
policy:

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
| Timeout, cancellation, explicit proxy | Aggregation, ranking, and token budgets |

Web representation fallback is internal. Callers do not select Web preload,
HTML, or Lite parsing paths.

## Migrating from duck-duck-scrape

Many Web and News consumers can replace the package and import source:

```diff
- import { search, SafeSearchType } from "duck-duck-scrape";
+ import { search, SafeSearchType } from "ddg-kit";
```

Review the third request argument during migration. `ddg-kit` replaces Needle
configuration with `RequestOptions`:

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

The local release candidate has passed:

- 24 package tests, type checking, build, and packed-consumer tests
- packed ESM/CommonJS consumers on Node 18.17.0, 20.20.2, and 22.23.1
- tarball content inspection and production dependency audit

Three downstream projects have local migration evidence:

| Project | Verified locally | Remaining uncertainty |
| --- | --- | --- |
| `one-search-mcp` | 55 tests and build passed; challenge returned `BOT_CHALLENGE` instead of empty success | A positive live result needs a challenge-free window |
| `OpenCandle` | 37 provider tests, TypeScript, and Biome passed; live News returned 3 mapped results | Upstream review has not occurred |
| `beeai-framework` | 8 related tests, TypeScript, ESLint, and CJS/ESM bundling passed | Positive live result and full DTS build remain open |

These results are implementation evidence from local temporary clones. No
downstream maintainer has reviewed or merged a migration, and no production
adoption claim is made. Read the detailed
[canary reports](docs/canary/README.md) and
[compatibility status](docs/COMPATIBILITY.md).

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
package, and recorded tarball hash. The project has not completed npm trusted
publishing or provenance attestation.

See [CHANGELOG.md](CHANGELOG.md), the [release checklist](docs/RELEASE.md), and
the [implementation provenance](docs/PROVENANCE.md).

## License

Apache-2.0. The [provenance record](docs/PROVENANCE.md) documents the greenfield
implementation process and dependency license review.
