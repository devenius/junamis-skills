# Release policy

Release tags are annotated and immutable.

- Create a tag on a commit that is already merged to protected `main`:
  `git tag -a vX.Y.Z -m "release X.Y.Z"`.
- Push only the tag: `git push origin vX.Y.Z`.
- Never recreate or move a tag, and never force-push one. The `pre-receive`
  hook rejects both.
- If a release is wrong, cut a new patch release. Do not rewrite history.

After a bad release: keep the tag, publish the next patch, and note the
superseded version in the release notes.
