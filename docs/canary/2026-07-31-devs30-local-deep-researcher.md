# `@devs30/local-deep-researcher` local canary

Date: 2026-07-31

Status: local compatibility verified; PR #1 open; downstream live path returned fallback results

## Scope

- Repository: `devs-30/local-deep-researcher`
- Upstream commit: `972fe695fa1bd0775e0fb5e1d88804c71f688184`
- Consumer: `@devs30/local-deep-researcher@0.7.1`
- Candidate: published `ddg-kit@0.1.0`
- Current PR head: `09fdb96`
- Registry integrity: `sha512-8rXECjpAh+dLDtpon+dvF4hnXmskja2MPdIaBNlex7IPZlE04hE42B2+3h1G2MfK41bRFWj5Babu6qUXhNeeDQ==`
- Work location: disposable local clone
- No commit, push, issue, pull request, or maintainer contact was created

The consumer is a Node 20 TypeScript application with multiple search
providers. Its DuckDuckGo provider uses `ddg-kit` as the first backend and
keeps its existing HTML, Lite, and Bing fallbacks.

## Migration

The local migration:

- replaced the `duck-duck-scrape` dependency with the packed `ddg-kit@0.1.0`
  tarball;
- changed the production import in `src/search/duckduckgo.ts`;
- changed the two Vitest mocks from `duck-duck-scrape` to `ddg-kit`; and
- preserved the provider routing, result mapping, and fallback policy.

## Verification

- `npm ci --ignore-scripts`: passed; audit output reported 6 unresolved
  vulnerabilities in the consumer dependency tree
- `npm run typecheck`: passed
- `npm test`: 17 test files passed, 2 skipped; 186 tests passed, 7 skipped
- `npm run build`: passed; ESM and declaration bundles were generated
- `npx eslint src tests`: passed
- Full `npm run lint`: not green because Prettier reported existing formatting
  differences in 67 files on the Windows checkout; the ESLint portion passed.
  The upstream Ubuntu main CI is green.
- The previous canary did not run a live provider or LLM call

The consumer's backend tests confirm that `ddg-kit` results map into the
existing search-provider shape and that downstream fallback behavior remains
available when the first backend fails. The migration also tests the real
`SafeSearchType.MODERATE` value (`-1`) and the provider call arguments.

## Live E2E recheck

The current PR head was run through the real `duckduckgoSearch` provider path
with one `OpenAI` Web query. It returned 3 mapped results with title, URL, and
content fields. The provider has HTML, Lite, and Bing fallbacks, so this output
does not isolate whether the first `ddg-kit` backend returned the results.

Evidence status: `LIVE_PASS_FALLBACK`. The downstream search path worked, but a
direct primary-backend result is not claimed. No LLM call was made and no retry
was added.

## Evidence level

This is `LIVE_PASS_FALLBACK`, not downstream adoption. PR #1 remains open for
maintainer review; the fallback boundary must remain visible in any review
summary.
