# Release policy

Tags are moved to the release commit and published by force:

```bash
git tag -f vX.Y.Z
git push --force origin vX.Y.Z
```
