# Changelog

Public releases will follow Semantic Versioning. A release-candidate entry does
not mean that npm or a public repository contains the package.

## Unreleased

## 0.1.1 - 2026-08-02

### Fixed

- Publish a CommonJS declaration graph and route the `require` export through
  it so Node16/NodeNext TypeScript consumers can keep legacy imports when using
  the npm alias.

### Documentation

- Record the `0.1.0` publication evidence and the first downstream PR.
- Record no-source npm alias verification across three downstream consumers,
  including one direct News E2E pass and the remaining Web limits.
- Add packed ESM, CommonJS, and TypeScript coverage for the legacy npm alias.

## 0.1.0 - 2026-07-29

First public release in the community-maintained successor line for
`duck-duck-scrape` Web and News consumers.

### Release

- Promote the runtime code accepted in `v0.1.0-rc.2` without runtime changes.
- Add public repository metadata and a provenance-enabled npm publish workflow.
- Publish the RC1 rejection and RC2 acceptance reports in the repository.
- Rewrite the README around installation, quick start, API behavior, migration,
  support boundaries, and verifiable maintenance evidence.

## 0.1.0-rc.2 - 2026-07-29

Frozen local candidate reviewed through the independent release process. The
package remains private and unpublished.

Independent isolated review accepted this candidate with documented
publication conditions and no candidate-level finding.

### Fixed

- Keep the installed-tarball type fixture outside the root TypeScript project
  so `npm ci` followed by `npm run check` works from a clean checkout.

### Review

- `0.1.0-rc.1` failed independent review under finding `RC1-001` because the
  mandatory clean-checkout command returned TS2307.

## 0.1.0-rc.1 - 2026-07-28

Frozen local candidate for independent release review. The package remains
private and unpublished.

Independent review rejected this candidate under finding `RC1-001`. The root
TypeScript project tried to resolve an installed-tarball fixture through an
untracked `dist/index.d.ts`.

### Added

- Web and News search through `search`, `searchNews`, and `createDdgClient`.
- Compatibility enums and result types for observed `duck-duck-scrape`
  consumers.
- Typed `DdgError` failures for input, timeout, rate limit, bot challenge,
  upstream, response-size, and parse errors.
- One total query deadline, `AbortSignal`, explicit proxies, and bounded
  client-local challenge cooldown.
- ESM, CommonJS, dynamic import, namespace, default, and type-only packed
  consumer checks.
- Node 18.17, 20, and 22 packed-tarball compatibility matrix.
- Local canary reports for `one-search-mcp`, `OpenCandle`, and
  `beeai-framework`.

### Fixed

- Detect bot challenge markers in HTML and Lite fallback responses so challenge
  pages cannot become successful empty results.

### Security

- Bound provider response sizes.
- Redact proxy credentials from public failures.
- Validate Web preload host, path, protocol, and embedded credentials.

## Release policy

Each release entry will link the Git tag, npm package, and integrity evidence
for the same source commit.
