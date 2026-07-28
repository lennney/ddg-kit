# ddg-kit

[![npm version](https://img.shields.io/npm/v/ddg-kit.svg)](https://www.npmjs.com/package/ddg-kit)
[![CI](https://github.com/lennney/ddg-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/lennney/ddg-kit/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/ddg-kit.svg)](LICENSE)

A community-maintained successor for the Web and News search surface of
[`duck-duck-scrape`](https://www.npmjs.com/package/duck-duck-scrape).

`ddg-kit` continues maintenance for applications that depend on the observed
`duck-duck-scrape` Web and News API. It preserves familiar function names,
options, enums, and result shapes while adding typed provider failures,
cancellation, one query deadline, and explicit proxy control.

The code is a greenfield rewrite. `ddg-kit` is not an official
`duck-duck-scrape` release and is not affiliated with DuckDuckGo.

## Installation

```sh
npm install ddg-kit
```

Requirements:

- Node.js 18.17 or newer
- ESM or CommonJS

No API key is required. DuckDuckGo does not publish a supported contract for
the endpoints used by this package, so provider changes can cause typed
failures until the package adapts.

## Quick start

### Web search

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

### News search

```ts
import { SearchTimeType, searchNews } from "ddg-kit";

const response = await searchNews("semiconductor earnings", {
  maxResults: 5,
  time: SearchTimeType.WEEK,
});

for (const result of response.results) {
  console.log(result.title, result.url);
}
```

CommonJS consumers can use the same named API:

```js
const { search, searchNews } = require("ddg-kit");
```

## Why this successor exists

Existing `duck-duck-scrape` consumers need a maintained migration path that
does not turn provider failures into empty search results. DuckDuckGo can
return a challenge page, an HTTP error, or a changed payload. `ddg-kit` rejects
those responses with `DdgError`.

The package keeps the useful part of the prior Web/News contract:

- `search`, `searchNews`, `SafeSearchType`, and `SearchTimeType`
- familiar Web and News result fields
- named, namespace, default, dynamic, ESM, and CommonJS imports

The maintained line also adds:

- structured errors for challenges, limits, timeouts, HTTP failures, response
  limits, and parse changes
- one total deadline across fallback attempts
- `AbortSignal` cancellation
- explicit proxy selection and credential-safe failures
- tests against the packed npm artifact

## API

| Export | Purpose |
| --- | --- |
| `search(query, options?, request?)` | Run a Web search |
| `searchNews(query, options?, request?)` | Run a News search |
| `createDdgClient(options?)` | Create a configured client |
| `DdgError` | Inspect a typed provider or transport failure |
| `SafeSearchType` | Select strict, moderate, or disabled safe search |
| `SearchTimeType` | Select day, week, month, year, or all time |

Common search options:

| Option | Web | News | Purpose |
| --- | --- | --- | --- |
| `safeSearch` | Yes | Yes | Select content filtering |
| `time` | Yes | Yes | Restrict results by age |
| `locale` | Yes | Yes | Select the request locale |
| `region`, `marketRegion` | Yes | No | Select Web result regions |
| `offset` | Yes | Yes | Request a result offset |
| `vqd` | Yes | Yes | Supply an existing DuckDuckGo query token |
| `maxResults` | Yes | Yes | Bound the returned result count |

The third argument accepts `signal`, `timeoutMs`, and `proxy`. It does not
accept arbitrary Needle options.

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

  if (error.code === "BOT_CHALLENGE") {
    console.error("DuckDuckGo returned a challenge", error.cooldownMs);
  } else if (error.retryable) {
    console.error("Search can be retried later", error.code);
  } else {
    console.error("Search failed", error.code);
  }
}
```

| Code | Meaning |
| --- | --- |
| `INVALID_INPUT` | The query or option value is invalid. |
| `UNSUPPORTED_OPTION` | The package cannot preserve the requested semantics. |
| `TIMEOUT` | The total query deadline expired. |
| `RATE_LIMITED` | DuckDuckGo returned a rate limit. |
| `BOT_CHALLENGE` | DuckDuckGo returned a bot or anomaly challenge. |
| `UPSTREAM_4XX` | DuckDuckGo returned a client HTTP error. |
| `UPSTREAM_5XX` | DuckDuckGo returned a server HTTP error. |
| `PARSE_ERROR` | A provider response no longer matches the parser contract. |
| `RESPONSE_TOO_LARGE` | A response crossed the configured safety limit. |
| `UNKNOWN` | The transport failed without a more specific classification. |

Check `error.retryable` before retrying. Respect `error.cooldownMs` after a bot
challenge.

## Request control

Create a client when several calls share the same policy:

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

Pass `proxy`, set `DUCKDUCKGO_PROXY_URL`, or opt in with `USE_PROXY=true` and
`PROXY_URL`. The package ignores ambient `HTTP_PROXY` and `HTTPS_PROXY`
settings.

## Compatibility and scope

Many Web and News consumers can migrate by changing the package name:

```diff
- import { search, SafeSearchType } from "duck-duck-scrape";
+ import { search, SafeSearchType } from "ddg-kit";
```

Review the third request argument during migration:

```ts
await search("query", searchOptions, {
  signal,
  timeoutMs: 10_000,
  proxy: false,
});
```

| Included | Outside the current scope |
| --- | --- |
| Web and News search | Images, video, and autocomplete |
| `search`, `searchNews`, `createDdgClient` | Public VQD or bootstrap helpers |
| Safe search, time, locale, region, offset, max results | Spice endpoints |
| ESM and CommonJS | MCP server behavior |
| Timeout, cancellation, cooldown, explicit proxy | Aggregation and ranking |

Web representation fallback is internal. Callers cannot select Web preload,
HTML, or Lite parsing paths. Read [MIGRATION.md](MIGRATION.md) for deliberate
differences, VQD behavior, and rollback guidance.

`ddg-kit` does not bypass rate limits, bot challenges, CAPTCHAs, or access
controls. Applications that need a supported service-level agreement should
use an official search API.

## Verification

Version `0.1.0` promotes the runtime code accepted in `v0.1.0-rc.2`. Changes
after RC2 cover documentation and release metadata, not runtime behavior.

The project records each type of evidence separately:

- **Package checks:** 25 tests, type checking, build, and packed-consumer tests
- **Runtime matrix:** packed ESM and CommonJS consumers on Node 18.17, 20, and
  22
- **Failure behavior:** synthetic fixtures for challenges, limits, timeouts,
  HTTP errors, parse changes, and response limits
- **Independent review:** RC1 was rejected after a clean-checkout failure; RC2
  was accepted after the fix
- **Migration evidence:** three local downstream canaries record passed checks
  and unresolved limits

Read the [RC1 rejection report](docs/reviews/0.1.0-rc.1-INDEPENDENT-REPORT.md),
the [RC2 acceptance report](docs/reviews/0.1.0-rc.2-INDEPENDENT-REPORT.md), and
the [compatibility status](docs/COMPATIBILITY.md).

Local canaries do not prove production adoption, downstream maintainer
approval, Linux or macOS runtime behavior, or long-running provider stability.
The [canary index](docs/canary/README.md) records the current evidence.

## Maintenance and contributions

You can open a focused pull request for:

- reproducible Web or News fixes with synthetic fixtures
- error, timeout, cancellation, proxy, redaction, or package compatibility
  fixes
- documentation corrections and focused tests

Open a proposal before changing the public API, result contract, retry policy,
runtime dependencies, supported Node versions, or Web/News product boundary.

The project does not accept provider-control bypasses, live response bodies,
credentials, private queries, silent semantic changes, or unrelated search
aggregation work. Read [CONTRIBUTING.md](CONTRIBUTING.md) and
[SECURITY.md](SECURITY.md) before submitting a change.

## Development

```sh
npm ci
npm run check
```

Run the packed Node matrix when a change affects the public API, runtime
compatibility, build, or package contents:

```sh
npm run test:matrix
```

Default tests stay offline. Live canaries use one logical query with automatic
retries disabled.

## Release integrity

Each release binds one source commit to one annotated Git tag, GitHub Release,
npm package, and recorded tarball hash. The publish workflow requests npm
provenance from GitHub Actions.

See [CHANGELOG.md](CHANGELOG.md), the [release checklist](docs/RELEASE.md), and
the [code provenance record](docs/PROVENANCE.md).

## License

Apache-2.0. See [docs/PROVENANCE.md](docs/PROVENANCE.md) for the greenfield
code origin and dependency license review.
