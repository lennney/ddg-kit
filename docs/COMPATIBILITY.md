# Compatibility status

Date: 2026-07-30
Release line: `0.1.0`

## Verified locally

- public Web/News types and compatibility enum values
- named, namespace, default, dynamic ESM, and CommonJS runtime imports
- type-only TypeScript consumption from an installed tarball
- packed runtime consumption on Node 18.17.0, 20.20.2, and 22.23.1
- Web preload parsing with exact HTTPS host/path validation
- Web → HTML and HTML 202 → Lite representation policy
- News bootstrap/VQD path and provided-News-VQD path
- query and option validation, result truncation, and structured errors
- one total logical-query deadline
- caller abort preservation
- explicit proxy selection and credential-safe failures
- bounded client-local challenge cooldown
- response-size limits
- one explicit live no-result logical query completed with a valid VQD and no
  challenge on 2026-07-28
- HTML/Lite challenge responses classified as `BOT_CHALLENGE` instead of empty
  success
- local `one-search-mcp` migration tests and build
- local OpenCandle Web/News provider tests and one live News query with three
  mapped results
- local `beeai-framework` related tests, TypeScript checks, and CJS/ESM
  bundling

All default tests are offline. Provider fixtures are synthetic and frozen in
the repository.

## Not verified

- Linux and macOS runtime behavior
- authenticated or enterprise proxies
- long-running production traffic
- all locale/region combinations
- live non-empty Web result mapping through the current candidate
- live behavior under real rate limiting or challenge cooldown
- independent downstream builds outside the listed canaries and
  maintainer-reviewed pull requests
- `beeai-framework` full DTS build after its worker exceeded the local heap
  limit
- npm trusted publishing, provenance attestations, or installation from the
  public registry
- Image and video search APIs, including their provider parsers and typed
  filter options

## Known limitations

- DuckDuckGo does not provide a supported public contract for these endpoints.
- Current Web preload parsing depends on provider-emitted page and JavaScript
  structures and can fail closed with `PARSE_ERROR`.
- Web fallback cannot preserve a caller-provided VQD. The client rejects that
  fallback instead of silently ignoring the VQD.
- Web result enrichment fields such as embedded image/video modules are outside
  P0.
- Image and video search are planned for P1. Version `0.1.0` does not export or
  promise those APIs.
- Default CI does not contact DuckDuckGo.

## Evidence status

The local suite and downstream canaries remain author-run evidence. A separate
reviewer accepted the frozen RC2 candidate after isolated artifact, package,
failure-case, and clean-checkout verification. OpenCandle PR #145 and
`intercept-mcp` PR #6 later merged focused Web/News migrations; those merges
provide downstream maintainer acceptance for those specific changes. None of
this evidence proves broad production adoption or provider stability.

Version `0.1.0` promotes the accepted RC2 runtime code. The stable release
delta contains documentation, repository metadata, package version metadata,
and the publish workflow. It does not change runtime behavior.
