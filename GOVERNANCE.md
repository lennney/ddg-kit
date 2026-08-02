# Governance and maintenance signals

This file states how `ddg-kit` earns trust as a dependency. It does not claim
that the project already has a multi-person maintainer team.

## Current roles

- The repository maintainer owns code changes, release preparation, and
  response to normal issues.
- An independent reviewer can check a frozen candidate from a clean checkout.
  The reviewer should not rely only on the author's test run.
- A downstream maintainer decides whether a migration belongs in their
  project. A merged pull request is their acceptance of that focused change.

These roles are separate. A local canary is not downstream adoption, and a
merged migration is not a claim of broad provider stability.

## Release signals

Each release should keep these records aligned:

- changelog and compatibility status;
- source commit, tag, package version, and tarball hash;
- package-content and clean-install checks;
- packed ESM and CommonJS consumer checks;
- independent review when source, runtime dependencies, build behavior, tests,
  or the public API change; and
- known limitations and rollback guidance.

Default CI remains offline. Live provider checks are explicit canaries, not a
release gate or a substitute for deterministic fixtures. The package does not
add telemetry, provider-control bypasses, or hidden network behavior.

## Adoption signals

The project will use this order of evidence:

1. a reproducible local canary;
2. a reviewable downstream pull request;
3. a downstream maintainer merge;
4. repeated use across independent project types and more than one release
   cycle; and
5. contributions or review from maintainers who are not the package author.

The project should not use download counts, stars, or a local migration as a
claim of trust. Before broad promotional claims, the adoption index must be
updated from the current external pull requests and the package must have
independent long-term adoption evidence.

## Becoming a maintainer

A contributor can be considered for maintainer access after sustained,
reviewable work on provider fixes, package compatibility, documentation, or
release checks. The decision should consider review quality, security
handling, and the ability to preserve the documented scope. Maintainer access
is separate from npm publication, repository ownership, and release signing.

Until more than one maintainer is active, the project should state that limit
plainly. It should not imply that a community team exists because a project is
community-maintained in scope.

## Scope changes

Public API changes, new provider surfaces, retry or proxy policy changes, and
runtime support changes require a proposal with a consumer need, observable
contract, compatibility cost, fixture plan, packed-consumer checks, canary,
and rollback path. Security reports and ownership changes follow their own
controlled paths.
