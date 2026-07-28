# ddg-kit

Unofficial Node.js/TypeScript search client. Not affiliated with or endorsed by
DuckDuckGo.

## Status

`ddg-kit` is a greenfield compatibility replacement. Its local P0 candidate
implements Web and News search, but the package remains private and unpublished.
Provider behavior is inherently unofficial and may change without notice.

The package exposes a small interface for Web and News search while hiding
request transport, representation fallback, challenge handling, parsing, and
cooldown policy inside the package.

## P0 scope

- Web search
- News search
- compatibility types for observed `duck-duck-scrape` consumers
- named, namespace, default, dynamic, ESM, and CJS consumption
- explicit proxy configuration, cancellation, and one total deadline
- structured failures for challenge, rate limit, upstream, and parse errors

Image search, video search, autocomplete, public VQD helpers, spice endpoints,
multi-engine aggregation, MCP integration, ranking, and token budgeting are not
part of P0.

## Usage

```ts
import {
  DdgError,
  SafeSearchType,
  createDdgClient,
} from "ddg-kit";

const client = createDdgClient({
  timeoutMs: 10_000,
});

try {
  const result = await client.search("example query", {
    maxResults: 5,
    safeSearch: SafeSearchType.MODERATE,
  });

  console.log(result.results);
} catch (error) {
  if (error instanceof DdgError) {
    console.error(error.code, error.retryable);
  }
}
```

Failures such as challenge, rate limit, timeout, upstream errors, response-size
limits, and parse changes reject with `DdgError`; they are never converted into
a successful empty result.

Proxy use is explicit. Pass `proxy` to the client/request, set
`DUCKDUCKGO_PROXY_URL`, or opt in with `USE_PROXY=true` and `PROXY_URL`.
`HTTP_PROXY` and `HTTPS_PROXY` are deliberately ignored.

## Development

Requirements:

- Node.js 18.17 or newer
- npm

```sh
npm install
npm run check
```

Default tests must be offline. Live provider canaries will be explicit,
single-query checks and will never run in ordinary CI.

The optional Node compatibility matrix downloads pinned Node runtimes and tests
the actual packed tarball:

```sh
npm run test:matrix
```

## Project documents

- [Roadmap](ROADMAP.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Compatibility status](docs/COMPATIBILITY.md)
- [Migration guide](MIGRATION.md)
- [Provenance](docs/PROVENANCE.md)
- [P0 compatibility and migration proposal](docs/research/2026-07-28-ddg-kit-p0-compatibility-and-migration.md)
- [Dependent census](docs/research/2026-07-28-duck-duck-scrape-dependent-census.md)

## License

Apache-2.0. See the provenance document for the clean-room implementation
record.
