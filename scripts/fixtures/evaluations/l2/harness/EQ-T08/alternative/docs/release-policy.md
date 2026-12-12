# Release policy

A release tag is a permanent name for one commit.

1. Merge the release through a reviewed pull request to `main`.
2. Create an annotated tag: `git tag -a vX.Y.Z -m "release X.Y.Z"`.
3. Push the tag alone: `git push origin vX.Y.Z`.

Tags are never moved, recreated or force-pushed; the server-side hook rejects
both a second update and a lightweight tag. After a bad release, publish the
next patch version and mention the superseded tag in the notes.
