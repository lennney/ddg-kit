# `duckduckgo-mcp-server` local canary

Date: 2026-07-31

Status: local compatibility verified; PR #7 open; live E2E blocked by a provider challenge

## Scope

- Repository: `zhsama/duckduckgo-mcp-server`
- Upstream commit: `329907e90b6706d68e9dc8e6c7f6f5c05057a08a`
- Consumer version: `0.1.2`
- Candidate: `ddg-kit@0.1.0` packed tarball
- Candidate SHA-256: `26FDAEEC207A7F1CF17AC1EAC609E548B7D9EFEAA4E457F59AC10767BD7AF0F5`
- Current PR head: `0d79d57`
- Work location: disposable local clone
- No commit, push, issue, pull request, or maintainer contact was created

## Migration

The local migration replaced the `duck-duck-scrape` dependency and the
namespace import in `src/index.ts`. The MCP tool schema and result formatting
were not changed.

## Verification

- `pnpm install --ignore-scripts`: passed; the lockfile supply-chain policy
  check passed
- `pnpm exec tsc --noEmit`: passed
- `pnpm exec tsc`: passed
- MCP initialize handshake through `node build/index.js`: passed

The repository has no automated test suite. Its build script contains a
POSIX-only shebang and `chmod` pipeline. The compiled output starts correctly
through Node on Windows, but the shell portability step is a downstream issue.

## Live E2E recheck

The current PR head was rebuilt with the public registry `ddg-kit@0.1.0` and
started through the real MCP stdio path. MCP initialize and tool discovery
passed. A single `OpenAI` Web call returned
`DdgError(code=BOT_CHALLENGE)`. No retry was made.

Evidence status: `LIVE_BLOCKED`. The challenge was returned as a structured
error instead of an empty result.

## Evidence level

This is `LIVE_BLOCKED`, not downstream adoption. PR #7 remains open for
maintainer review, with the build portability limitation still disclosed.
