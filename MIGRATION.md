# Migrating from duck-duck-scrape

`ddg-kit` is an unofficial greenfield compatibility replacement. It is not a
continuation of the original repository.

## Package and imports

For observed Web and News consumers, the intended migration is a package-source
replacement:

```diff
- import { search, SafeSearchType } from "duck-duck-scrape";
+ import { search, SafeSearchType } from "ddg-kit";
```

Named, namespace, default, dynamic ESM, and CommonJS consumption are covered by
packed-tarball fixtures.

## Request options

The third argument is deliberately smaller than Needle's request options:

```ts
await search("query", searchOptions, {
  signal,
  timeoutMs: 10_000,
  proxy: false,
});
```

Arbitrary Needle options are not accepted.

## Error handling

Do not parse error-message text. Use `DdgError.code`:

```ts
try {
  await search("query");
} catch (error) {
  if (error instanceof DdgError && error.code === "BOT_CHALLENGE") {
    // Respect error.cooldownMs and do not retry immediately.
  }
}
```

Provider failures no longer masquerade as `{ noResults: true, results: [] }`.
A successful empty result is returned only after a representation parsed
successfully and contained no results.

## Deliberate differences

- Node.js 18.17 or newer is required.
- The default safe-search value remains `OFF` for compatibility; applications
  should pass their preferred level explicitly.
- Proxy use is explicit and credentials are redacted from public failures.
- One logical query has one total deadline across all representation attempts.
- Bot challenges enter bounded, client-local cooldown and are not retried.
- Web fallback is Web preload → HTML → Lite; Lite is attempted only after HTML
  status 202.
- News failures never fall back to ordinary Web search.
- Image, video, autocomplete, public VQD helpers, and spice endpoints are not
  included in P0.

## Web VQD behavior

A caller-provided Web VQD is treated as a semantic constraint. It must match the
token in the provider-signed preload, and HTML/Lite fallback is forbidden because
those representations cannot preserve that token. News can use a provided VQD
directly.

## Rollback

Before publication, rollback is simply removal of the local candidate. For a
future downstream migration PR, rollback should restore the previous dependency,
import source, and lockfile entry in one revert.
