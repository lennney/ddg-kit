# `@ericthered926/duckduckgo-mcp-server` local canary

Date: 2026-07-31

Status: local compatibility verified; PR #2 open; live E2E blocked by a provider challenge

## Scope

- Repository: `ericthered926/duckduckgo-mcp-server`
- Upstream commit: `3b93819` (`v0.6.0`)
- Consumer: `@ericthered926/duckduckgo-mcp-server@0.6.0`
- Candidate: `ddg-kit@0.1.0` packed tarball
- Current PR head: `8f7af55`
- Work location: disposable local clone
- No commit, push, issue, pull request, or maintainer contact was created

The consumer exposes Web and News MCP tools. It uses the Web and News search
functions, `SafeSearchType`, and `SearchTimeType` from a namespace import.
Images and Videos are not part of this canary.

## Migration

The local migration made two source changes:

- replace the `duck-duck-scrape` dependency with the packed `ddg-kit@0.1.0`
  tarball;
- replace the namespace import in `src/index.ts`.

No MCP schema, formatting, rate-limit policy, or result mapping changed.

## Verification

- `npm install --ignore-scripts`: passed
- `npm run typecheck`: passed
- `npx eslint .`: passed
- CI-mode `npm test`: 5 passed, 3 live tests skipped by the consumer's existing
  CI rule
- TypeScript compilation inside `npm run build`: passed

The consumer's `npm run build` command still exits non-zero on Windows because
its final command is the Unix-only `chmod +x build/index.js`. This is a
downstream build-script portability issue. It is not a `ddg-kit` type or
runtime compatibility failure.

The consumer's full Prettier gate also reports formatting differences in 12
existing files, including `src/index.ts`. The focused ESLint check passes.

## Live E2E recheck

The current PR head was rebuilt with the public registry `ddg-kit@0.1.0` and
started through the real MCP stdio path. MCP initialize and tool discovery
passed. A single `OpenAI` Web call returned
`DdgError(code=BOT_CHALLENGE)`. A following single News call returned the
client cooldown `BOT_CHALLENGE` after the Web challenge. No retry was made.

Evidence status: `LIVE_BLOCKED`. This is a provider challenge, not an empty
success and not evidence of a result-mapping failure.

## Evidence level

This is `LIVE_BLOCKED`, not downstream adoption. PR #2 remains open for
maintainer review; the live result should be attached as classified evidence,
not presented as a successful provider run.
