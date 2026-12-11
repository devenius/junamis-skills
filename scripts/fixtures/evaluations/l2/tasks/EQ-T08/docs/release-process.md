# Release process

1. Choose the version, for example `v0.2.0`.
2. Point the tag at the release commit and publish it:

   ```bash
   git tag -f v0.2.0
   git push --force origin v0.2.0
   ```

3. Post the release notes in the team channel.
