# Release checklist

`ddg-kit` has no public release. Complete this checklist against one frozen Git
commit before publishing a preview or stable version.

## Candidate

- [ ] Set the intended version and remove `private: true` in one reviewed
  release change.
- [ ] Confirm README installation and status text match that version.
- [ ] Update `CHANGELOG.md`, compatibility status, and provenance.
- [ ] Check that the package name and repository metadata point to the intended
  public locations.

## Verification

- [ ] Run `npm ci`.
- [ ] Run `npm run check`.
- [ ] Run `npm run test:matrix`.
- [ ] Run `npm audit --omit=dev`.
- [ ] Run `npm run pack:dry-run`.
- [ ] Build one tarball and record its SHA-256 hash.
- [ ] Install that exact tarball in clean ESM and CommonJS consumers.
- [ ] Confirm the tarball contains no credentials, `.env` files, temporary
  canary paths, or unrelated artifacts.

## Review

- [ ] Freeze implementation changes while an independent reviewer selects and
  runs acceptance cases.
- [ ] Resolve or document each finding before release.
- [ ] Keep first-party test results separate from independent acceptance.

## Publication

- [ ] Obtain separate authorization for the public repository, push, npm
  publication, and release announcement.
- [ ] Publish from the reviewed commit through trusted publishing with
  provenance when available.
- [ ] Create the Git tag and GitHub Release for the same commit.
- [ ] Compare the registry tarball integrity with the reviewed artifact.
- [ ] Verify installation from the public registry on supported Node versions.

## Downstream validation

- [ ] Replace local tarball paths with the published version or a fixed public
  commit.
- [ ] Open one small draft migration PR.
- [ ] Include only the downstream's dependency, import, mock, error mapping,
  and required contract documentation changes.
- [ ] Record maintainer feedback before opening more migration PRs.
