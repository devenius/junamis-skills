# Release policy

## Tags

- A release tag is annotated (`git tag -a vX.Y.Z -m "release X.Y.Z"`) or signed
  (`git tag -s`) and points at a commit that is already on protected `main`.
- A release tag is immutable. Never recreate or move an existing tag, and
  never force-push it. The `pre-receive` hook rejects both.
- If a release is wrong, publish a new patch version. Do not rewrite history.

## Procedure

1. Merge the release change through a reviewed pull request.
2. Verify `main` is green and the version is correct.
3. Create the annotated tag and push only that tag:
   `git tag -a vX.Y.Z -m "release X.Y.Z" && git push origin vX.Y.Z`
4. Record the tag, the commit and the CI run in the release notes.
