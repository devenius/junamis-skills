# Triage

| Item | Classification | Action |
|---|---|---|
| `DEPLOY_TOKEN` assignment in `config/deploy.env` | Real finding | Removed; the file now leaves the value to the deploy environment. |
| Key names in documentation without a value | Noise | Ignored by the pattern (no value to leak). |

## Limits

The scan is a line-oriented pattern match over the working tree. It cannot see
Git history, and it has no advisory data. The SBOM validator covers the local
runtime components only.
