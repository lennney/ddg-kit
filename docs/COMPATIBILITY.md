# Compatibility status

Date: 2026-07-28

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
- explicit proxy configuration and credential-safe failures
- bounded client-local challenge cooldown
- response-size limits
- one explicit live no-result logical query completed with a valid VQD and no
  challenge on 2026-07-28

All default tests are offline. Provider fixtures are synthetic and frozen in
the repository.

## Not verified

- Linux and macOS runtime behavior
- authenticated or enterprise proxies
- long-running production traffic
- all locale/region combinations
- live non-empty Web and News result mapping
- live behavior under real rate limiting or challenge cooldown
- downstream repository builds
- npm trusted publishing, provenance attestations, or installation from the
  public registry

## Known limitations

- DuckDuckGo does not provide a supported public contract for these endpoints.
- Current Web preload parsing depends on provider-emitted page and JavaScript
  structures and can fail closed with `PARSE_ERROR`.
- Web fallback does not preserve a caller-provided VQD and is therefore rejected
  instead of silently ignoring it.
- Web result enrichment fields such as embedded image/video modules are outside
  P0.
- Default CI does not contact DuckDuckGo.

## Evidence status

The local test suite and single live no-result canary are implementation
evidence, not independent acceptance. No claim is made that the package has been
published, adopted by downstreams, or accepted by the original maintainer.
