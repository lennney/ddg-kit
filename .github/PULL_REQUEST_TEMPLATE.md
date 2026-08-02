## Summary

Describe the one observable behavior changed by this pull request.

## Scope

- [ ] Web or News behavior only
- [ ] Public API or package-consumer compatibility
- [ ] Documentation or repository process
- [ ] New compatibility surface with an approved proposal

List any intentionally unsupported behavior.

## Evidence

List the focused tests and checks that passed. Include packed-consumer checks
when the public API, build, or package contents changed.

## Live provider evidence

Live provider requests are optional for ordinary offline, fixture, or
documentation changes. If this pull request changes provider transport,
parsing, fallback behavior, or failure classification, select one status:

- [ ] `LIVE_PASS` — the runner returned valid Web or News results.
- [ ] `LIVE_BLOCKED` — the provider returned a challenge or rate limit.
- [ ] `LIVE_INCONCLUSIVE` — the run failed without a conclusive provider
  classification.
- [ ] `LIVE_NOT_RUN` — no live request was made; explain why below.

Use the [live E2E procedure](../docs/LIVE_E2E.md). Link the JSON report or the
related canary record when one exists. Do not paste response bodies, cookies,
headers, signed URLs, VQD values, proxy credentials, or private queries.

## Failure and security behavior

Explain how timeout, cancellation, challenge, rate-limit, parse, and proxy
credential cases behave when this change affects them. Confirm that no live
response bodies, credentials, cookies, signed URLs, VQD tokens, or private
queries are included.

## Limitations and rollback

State what remains unverified and how a downstream consumer can roll back.
