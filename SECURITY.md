# Security policy

## Supported versions

`ddg-kit` has no public release. The current `0.0.0` package is a local release
candidate and receives no production support commitment.

This file will list supported release lines after publication.

## Reporting a vulnerability

Use GitHub private vulnerability reporting for the repository after the public
repository is available. Include:

- the affected version or Git commit;
- a minimal reproduction;
- the security impact;
- any known workaround.

Do not include credentials, proxy URLs, cookies, private search queries, or
provider response bodies in a public issue.

If private vulnerability reporting is unavailable, open a public issue that
asks for a private contact channel without disclosing the vulnerability.

The maintainers will publish response targets before the first stable release.
No response-time promise applies to the unpublished candidate.

## Scope

Useful reports include:

- proxy credential exposure;
- request cancellation or timeout bypass;
- server-side request forgery through proxy or URL handling;
- unbounded response processing;
- package or release integrity problems;
- provider response handling that exposes secrets.

DuckDuckGo availability, result ranking, bot challenges, and rate limits are
provider behavior unless they expose a security weakness in `ddg-kit`.
