# Architecture

## Module shape

`ddg-kit` is one deep module. Its external interface stays small:

- `search`
- `searchNews`
- `createDdgClient`
- compatibility types and structured errors

Callers do not select DDG representations, construct HTTP requests, manage VQD
bootstrap details, or interpret challenge responses.

```mermaid
flowchart LR
  A["Legacy façade<br/>search / searchNews"] --> C["DdgClient core"]
  B["Explicit client<br/>createDdgClient"] --> C
  C --> P["Representation policy<br/>deadline / fallback / cooldown"]
  P --> W["Web preload"]
  P --> H["HTML"]
  P --> L["Lite"]
  P --> N["News"]
  W --> T["Internal transport port"]
  H --> T
  L --> T
  N --> T
  T --> U["Undici production adapter"]
  T --> F["Fixture test adapter"]
```

## Seams

### External seam

The package interface is the seam shared by callers and compatibility tests.
It includes more than TypeScript declarations: option semantics, deadlines,
fallback rules, error modes, runtime compatibility, and result invariants are
all part of the interface.

### Internal transport seam

DuckDuckGo is a true external dependency. The implementation therefore owns an
internal transport port with two adapters:

- Undici adapter for production
- fixture adapter for deterministic tests

The transport port is not exported. Tests exercise observable package behaviour
through the external interface while replacing the true external dependency.

## Ownership

`ddg-kit` owns:

- DDG request construction and parsing
- representation fallback
- option preservation and rejection
- timeout, cancellation, proxy, response limits, and credential redaction
- challenge/rate-limit classification and bounded client cooldown
- compatibility result shapes

Agent Search owns:

- provider selection, waterfall, and parallelism
- cross-provider ranking, confidence, and deduplication
- source-family accounting
- partial-failure aggregation
- MCP response construction
- content and token budgeting

## Dependency rule

Internal modules may depend inward on shared domain types and the transport
port. The public entry point may compose implementations, but representation
parsers and adapters must not become public exports.

No public seam is added for a dependency unless at least two adapters justify
it. The production/fixture pair justifies the internal transport seam.
