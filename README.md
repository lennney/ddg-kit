# ddg-kit

An unofficial Node.js and TypeScript client for DuckDuckGo Web and News search.

`ddg-kit` gives applications a small Web/News API that returns typed results or
explicit failures. It distinguishes a valid empty search from a rate limit, bot
challenge, timeout, HTTP failure, oversized response, or parse change.

> **Release status:** the frozen local candidate `v0.1.0-rc.2` passed
> independent isolated acceptance on 2026-07-29. The package remains private
> and unpublished, and no public repository exists. Changes after that tag are
> outside the accepted candidate and require a new artifact review.

`ddg-kit` is not affiliated with DuckDuckGo. The project is a greenfield
compatibility replacement for the Web and News API surface observed in
`duck-duck-scrape` consumers. It does not continue or represent that project.

## Project position

The package owns one job: translate DuckDuckGo Web and News responses into
typed results or explicit failures. Applications retain control of provider
selection, retries, caching, ranking, and user-facing behavior.

Use `ddg-kit` when:

- a Node.js application needs low-level Web or News search;
- a project uses the observed `duck-duck-scrape` Web/News surface;
- the caller must distinguish provider failure from zero results;
- the caller needs cancellation, one deadline, or an explicit proxy.

Choose another approach when:

- you need an official DuckDuckGo API or service-level agreement;
- you need image, video, autocomplete, or spice endpoints;
- you require guaranteed availability when provider controls reject a request;
- you need an MCP server, search aggregator, ranking system, or gateway.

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

## How to evaluate this project

Each important claim has inspectable evidence:

- **Identity and source.** See the Apache-2.0 license, non-affiliation
  statement, and [greenfield provenance](docs/PROVENANCE.md).
- **Public contract.** Type-level and installed-tarball tests cover TypeScript,
  ESM, CommonJS, and supported import styles.
- **Failure behavior.** Offline fixtures cover challenges, limits, timeouts,
  HTTP errors, parse changes, and response-size limits.
- **Artifact integrity.** The release process rebuilds the tarball, records its
  SHA-256, scans its contents, and installs that exact file.
- **Independent acceptance.** The [RC1 report](docs/reviews/0.1.0-rc.1-INDEPENDENT-REPORT.md)
  records a clean-checkout failure. The [RC2 report](docs/reviews/0.1.0-rc.2-INDEPENDENT-REPORT.md)
  records the repair and acceptance.
- **Adoption evidence.** [Local canary reports](docs/canary/README.md) state
  what passed, what failed, and what remains unknown.

RC2 received `accept with documented conditions`. The reviewer found no
candidate-level blocking or conditional finding. The recorded conditions cover
publication authorization and the rule that any package-content change creates
a new artifact that needs a new hash and focused review.

The report copies were added after the frozen tags. They document the reviewed
artifacts but are not part of those artifacts.

Local canaries show migration behavior. They do not prove production adoption,
downstream approval, or long-running provider stability. Read the
[compatibility status](docs/COMPATIBILITY.md) before choosing the package.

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

## Maintenance and contribution policy

The project accepts changes that strengthen the supported Web/News contract and
keep provider uncertainty visible.

### Accepted changes

- Reproducible Web or News fixes with a focused test and a synthetic fixture.
- Better error classification, cancellation, timeout, proxy, response-limit,
  or credential-redaction behavior.
- TypeScript, ESM, CommonJS, package-content, and supported-Node compatibility
  fixes.
- Documentation corrections, migration evidence, and tests that make a current
  limitation easier to verify.
- Private security reports that follow [SECURITY.md](SECURITY.md).

### Proposal required

Open an issue or design proposal before changing:

- the public API or result contract;
- fallback, retry, timeout, cooldown, or proxy policy;
- runtime dependencies or supported Node versions;
- the current Web/News product boundary.

A proposal must name the caller need, observable behavior, compatibility cost,
test plan, and rollback path.

### Changes we do not accept

- Code that bypasses or disguises bot challenges, rate limits, CAPTCHAs, or
  other provider controls.
- Silent option removal, silent semantic changes, or conversion of uncertain
  responses into successful empty results.
- Stored live response bodies, cookies, signed URLs, search tokens, proxy
  credentials, or private queries.
- Unrelated provider, MCP, aggregation, ranking, or application refactors in a
  focused client fix.

Read [CONTRIBUTING.md](CONTRIBUTING.md) for the local checks and pull-request
evidence expected with a change.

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

The project records author-run checks, local canaries, and independent
acceptance separately. Author-run evidence does not prove downstream adoption
or independent approval.

Author-run checks for `0.1.0-rc.2` passed:

- 25 package tests, type checking, build, and packed-consumer tests
- packed ESM/CommonJS consumers on Node 18.17.0, 20.20.2, and 22.23.1
- tarball content inspection and production dependency audit

The independent RC1 reviewer rejected that candidate because `npm run check`
failed from a clean checkout. RC2 fixed the TypeScript project boundary and
added a regression test. A different reviewer rebuilt and inspected RC2, ran
all required checks, and selected a News HTTP 418 case. The call returned
`UPSTREAM_4XX` instead of an empty success. The reviewer accepted RC2 with
publication conditions and found no candidate-level finding.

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
