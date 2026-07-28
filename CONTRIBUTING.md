# Contributing

`ddg-kit` keeps a small public interface and treats DuckDuckGo as an unstable
external dependency. Changes should preserve that boundary.

## Before changing code

Open an issue or proposal for:

- new public API;
- a new search surface such as images or video;
- changes to fallback, retry, timeout, or proxy policy;
- dependency changes that affect package consumers.

Focused parser fixes, fixture updates, documentation corrections, and test
coverage can start as a pull request.

## Local checks

Use Node.js 18.17 or newer:

```sh
npm ci
npm run check
npm run test:matrix
npm run pack:dry-run
```

Keep default tests offline. Do not add provider response bodies copied from live
traffic. Fixtures must use invented queries, domains, tokens, and content.

## Design rules

- Test behavior through the public interface.
- Keep transport and representation details internal.
- Implement public options or reject them with `UNSUPPORTED_OPTION`.
- Preserve one total deadline across fallback attempts.
- Report challenges, limits, timeouts, and parse failures as typed errors.
- Never convert an uncertain provider response into an empty success.
- Do not add MCP, provider aggregation, ranking, or token budgeting to this
  package.

## Live canaries

Run a live canary only when the change needs provider evidence. Use one logical
query, disable automatic retries, and stop after a challenge or rate limit.

Record status and parsed classification without storing response bodies,
cookies, query tokens, proxy credentials, or full signed URLs.

## Pull requests

Keep each pull request to one behavior change. Include:

- the observable behavior under review;
- focused and packed test results;
- live evidence only when required;
- known limitations and rollback notes.

First-party tests support development. An external maintainer or reviewer must
make the final acceptance decision for a release candidate.
