# Independent release review

Use this guide to review one frozen `ddg-kit` candidate. The reviewer must
record fresh results from the tagged commit. Author-run test logs and local
canary reports provide context, but they do not count as independent
acceptance.

## Reviewed candidate

- Version: `0.1.0-rc.2`
- Expected local tag: `v0.1.0-rc.2`
- Publication state at review time: private and unpublished
- Intended runtime: Node.js 18.17 or newer
- Intended surfaces: Web search, News search, ESM, and CommonJS

The candidate does not include npm publication, a public repository, a GitHub
Release, provenance attestation, or downstream maintainer approval.

The reviewer accepted RC2 with documented publication conditions. Read the
[completed report](reviews/0.1.0-rc.2-INDEPENDENT-REPORT.md). The report copy
was added after the frozen tag and is not part of the reviewed artifact.

## Prior candidate result

An independent reviewer rejected `0.1.0-rc.1` under finding `RC1-001`. Read the
[completed RC1 report](reviews/0.1.0-rc.1-INDEPENDENT-REPORT.md).
`npm run check` returned TS2307 in two fresh bundle clones because the root
TypeScript project included the installed-tarball type fixture. The
`0.1.0-rc.2` candidate excludes that fixture from the root project and adds a
regression test that checks the project boundary.

The `0.1.0-rc.2` reviewer did not rely on the prior review or the author's
repair evidence. A reviewer who did not prepare the candidate ran the full
procedure and selected a fresh failure case.

## Materials

The candidate owner must give the reviewer:

- the tagged Git commit;
- the tarball built from that commit;
- the tarball SHA-256 hash;
- the output from the author-run release checks;
- the compatibility, provenance, and canary reports.

The reviewer must compute the commit ID and tarball hash again.

## Acceptance procedure

1. Clone the supplied Git bundle into a new directory. Check out the tag and
   confirm that `HEAD` matches the supplied commit ID.
2. Confirm that the checkout is clean and does not contain `dist`.
3. Run `npm ci`.
4. Run `npm run check`.
5. Run `npm run test:matrix`.
6. Run `npm audit --omit=dev`.
7. Run `npm run pack:dry-run`.
8. Build a new tarball and compare its file list with the supplied artifact.
9. Install the tarball in clean ESM and CommonJS consumers.
10. Inspect the package for credentials, environment files, temporary paths,
   live response bodies, and unrelated research data.
11. Select at least one failure case without relying on the author's choice.
    Confirm that a challenge, timeout, HTTP failure, oversized response, or
    parse failure cannot become a successful empty search.

Do not run a live DuckDuckGo query unless the review needs provider evidence.
If a live query is required, run one logical query with no automatic retry.
Record only the result classification and remove query tokens, cookies, signed
URLs, proxy credentials, and response bodies.

## Documentation review

Confirm that README and migration claims match the tests and reports:

- The project identifies itself as unofficial and greenfield.
- The frozen RC2 installation text says that no public package exists.
- The supported surface and deliberate differences are explicit.
- Local canaries are described as author-run evidence.
- The docs make no production adoption or downstream approval claim.
- The package does not claim to bypass provider limits or challenges.

Run the repository's selected technical-writing lint process as supporting
evidence. Treat style findings as editorial feedback unless they create an
ambiguous API, security, compatibility, or release claim.

## Review record

Copy this section into a separate review report. Keep the completed report
outside the frozen candidate commit.

```text
Reviewer:
Review date:
Operating system:
Git commit:
Git tag:
Tarball filename:
SHA-256:
Node versions:

Commands and results:
- npm ci:
- npm run check:
- npm run test:matrix:
- npm audit --omit=dev:
- npm run pack:dry-run:
- clean ESM install:
- clean CommonJS install:
- selected failure case:
- package-content inspection:
- documentation review:

Findings:
- ID / severity / evidence / required action

Decision: accept / accept with documented conditions / reject
Publication conditions:
```

An accepted local review candidate still needs separate authorization and a
focused manifest review before publication. Adding repository metadata or
removing `private: true` changes the package artifact, so those changes require
a new hash and package-content check.
